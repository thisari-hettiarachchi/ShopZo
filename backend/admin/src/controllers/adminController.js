import Order from "../models/Order.js";
import Product from "../models/Product.js";
import AdminUser from "../models/AdminUser.js";
import User from "../models/User.js";
import Vendor from "../models/Vendor.js";
import VendorNotification from "../models/VendorNotification.js";
import Review from "../models/Review.js";
import stripe from "../config/stripe.js";

const populateOrderRelations = (query) =>
	query
		.populate("user", "name email")
		.populate("vendor", "storeName")
		.populate({
			path: "products.product",
			select: "name images price category vendor",
			populate: { path: "vendor", select: "storeName" },
		});

const toNumber = (value) => Number(value || 0);
const allowedVendorStatuses = ["pending", "approved", "rejected", "suspended", "banned"];

const createVendorNotification = async ({ vendorId, type, title, message, action = "", metadata = {} }) => {
	await VendorNotification.create({
		vendor: vendorId,
		type,
		title,
		message,
		action,
		metadata,
	});
};

const getVendorAccountStatus = (vendor) => {
	if (vendor?.accountStatus) return vendor.accountStatus;
	return vendor?.isApproved ? "approved" : "pending";
};

const formatVendorForAdmin = (vendor) => {
	const status = getVendorAccountStatus(vendor);
	return {
		...vendor.toObject(),
		accountStatus: status,
		isApproved: status === "approved",
		approvalRequest: {
			...(vendor.approvalRequest || {}),
			status: vendor.approvalRequest?.status || (status === "approved" ? "approved" : status === "rejected" ? "rejected" : "pending"),
		},
	};
};

const buildOrderFlags = (order, userOrderTotals = new Map()) => {
	const flags = [];
	const products = Array.isArray(order.products) ? order.products : [];
	const productTotal = products.reduce((sum, item) => sum + toNumber(item.price) * toNumber(item.quantity), 0);
	const hasMissingUser = !order.user;
	const largeOrder = toNumber(order.total) >= 5000;
	const manyItems = products.length >= 8;
	const amountMismatch = products.length > 0 && Math.abs(productTotal - toNumber(order.total)) > 0.01;
	const repeatedHighValue = order.user && (userOrderTotals.get(String(order.user?._id || order.user)) || 0) >= 3 && toNumber(order.total) >= 1000;

	if (hasMissingUser) flags.push("Missing customer");
	if (largeOrder) flags.push("High order value");
	if (manyItems) flags.push("Large item count");
	if (amountMismatch) flags.push("Amount mismatch");
	if (repeatedHighValue) flags.push("Repeated high-value orders");

	return flags;
};

const buildAdminInsights = async () => {
	const [orders, vendors, products, customerCount, vendorCount] = await Promise.all([
		populateOrderRelations(Order.find({}).sort({ createdAt: -1 }).limit(300)),
		Vendor.find({}).select("storeName email accountStatus isApproved approvalRequest createdAt").sort({ createdAt: -1 }).limit(200).lean(),
		Product.find({}).select("_id").sort({ createdAt: -1 }).limit(500).lean(),
		User.countDocuments({}),
		Vendor.countDocuments({}),
	]);

	const totalSales = orders.reduce((sum, order) => sum + toNumber(order.total), 0);
	const revenueByVendorMap = new Map();
	const topProductsMap = new Map();
	const userHighValueCounts = new Map();

	for (const order of orders) {
		const userId = order.user ? String(order.user._id || order.user) : null;
		if (userId) {
			const current = userHighValueCounts.get(userId) || 0;
			if (toNumber(order.total) >= 1000) {
				userHighValueCounts.set(userId, current + 1);
			}
		}
	}

	const ordersWithFlags = orders
		.map((order) => ({
			order,
			flags: buildOrderFlags(order, userHighValueCounts),
		}))
		.filter((item) => item.flags.length > 0);

	for (const order of orders) {
		const vendorId = order.vendor ? String(order.vendor._id || order.vendor) : "unknown";
		const vendorName = order.vendor?.storeName || "Unknown vendor";
		revenueByVendorMap.set(vendorId, {
			vendorId,
			vendorName,
			revenue: (revenueByVendorMap.get(vendorId)?.revenue || 0) + toNumber(order.total),
			orders: (revenueByVendorMap.get(vendorId)?.orders || 0) + 1,
		});

		for (const item of Array.isArray(order.products) ? order.products : []) {
			const productId = item.product ? String(item.product._id || item.product) : null;
			if (!productId) continue;
			const productName = item.product?.name || "Product";
			const quantity = toNumber(item.quantity) || 0;
			const revenue = toNumber(item.price) * quantity;
			const current = topProductsMap.get(productId) || { productId, productName, quantity: 0, revenue: 0 };
			topProductsMap.set(productId, {
				...current,
				productName,
				quantity: current.quantity + quantity,
				revenue: current.revenue + revenue,
				image: item.product?.images?.[0] || current.image || null,
			});
		}
	}

	const revenuePerVendor = Array.from(revenueByVendorMap.values()).sort((a, b) => b.revenue - a.revenue);
	const topSellingProducts = Array.from(topProductsMap.values())
		.sort((a, b) => b.quantity - a.quantity)
		.slice(0, 8);
	const newOrders = orders.slice(0, 8);
	const vendorRequests = vendors.filter((vendor) => getVendorAccountStatus(vendor) === "pending").slice(0, 8);

	const notifications = [
		...newOrders.map((order) => ({
			id: `order-${order._id}`,
			type: "order",
			title: `New order #${String(order._id).slice(-6).toUpperCase()}`,
			description: `${order.user?.name || "Unknown customer"} placed an order worth LKR ${toNumber(order.total).toFixed(2)}`,
			severity: "info",
			createdAt: order.createdAt,
		})),
		...vendorRequests.map((vendor) => ({
			id: `vendor-${vendor._id}`,
			type: "vendor-request",
			title: "Vendor request pending",
			description: `${vendor.storeName || "Vendor"} is waiting for approval.`,
			severity: "warning",
			createdAt: vendor.createdAt,
		})),
		...ordersWithFlags.slice(0, 8).map(({ order, flags }) => ({
			id: `fraud-${order._id}`,
			type: "suspicious-order",
			title: `Suspicious order #${String(order._id).slice(-6).toUpperCase()}`,
			description: flags.join(" • "),
			severity: "danger",
			createdAt: order.createdAt,
		})),
	].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

	const DAYS_BACK = 14;
	const revenueByDayMap = new Map();
	const insightDayKeys = [];
	for (let i = DAYS_BACK - 1; i >= 0; i -= 1) {
		const date = new Date();
		date.setHours(0, 0, 0, 0);
		date.setDate(date.getDate() - i);
		const key = date.toISOString().slice(0, 10);
		insightDayKeys.push(key);
		revenueByDayMap.set(key, 0);
	}
	for (const order of orders) {
		const key = new Date(order.createdAt).toISOString().slice(0, 10);
		if (revenueByDayMap.has(key)) {
			revenueByDayMap.set(key, revenueByDayMap.get(key) + toNumber(order.total));
		}
	}

	return {
		stats: {
			sales: totalSales,
			orders: orders.length,
			customers: customerCount,
			products: products.length,
			vendors: vendorCount,
			vendorRequests: vendorRequests.length,
			suspiciousOrders: ordersWithFlags.length,
		},
		revenueData: insightDayKeys.map((key) => ({
			day: new Date(key).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
			revenue: revenueByDayMap.get(key) || 0,
		})),
		revenuePerVendor,
		topSellingProducts,
		newOrders,
		vendorRequests,
		suspiciousOrders: ordersWithFlags,
		notifications,
	};
};

export const getAdminOrders = async (_req, res) => {
	try {
		const orders = await Order.find({})
			.sort({ createdAt: -1 })
			.limit(200)
			.populate("user", "name email")
			.populate("vendor", "storeName")
			.populate("products.product", "name images price");

		res.json(orders);
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

export const updateAdminOrderStatus = async (req, res) => {
	try {
		const { status } = req.body;
		const order = await Order.findById(req.params.id);

		if (!order) {
			return res.status(404).json({ message: "Order not found" });
		}

		if (typeof status === "string" && status.trim()) {
			order.status = status.trim();
		}

		await order.save();
		await order.populate("user", "name email");
		await order.populate("vendor", "storeName");
		await order.populate("products.product", "name images price");

		res.json(order);
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

export const getAdminPayments = async (_req, res) => {
	try {
		const orders = await Order.find({})
			.sort({ createdAt: -1 })
			.limit(300)
			.populate("user", "name email")
			.populate("vendor", "storeName");

		const paid = orders.filter((order) => order.paymentStatus === "paid" || order.paymentMethod === "cod");
		const totalCollected = paid
			.filter((order) => order.paymentStatus === "paid")
			.reduce((sum, order) => sum + toNumber(order.amountPaid || order.total), 0);
		const totalRefunded = orders
			.filter((order) => order.paymentStatus === "refunded")
			.reduce((sum, order) => sum + toNumber(order.amountPaid || order.total), 0);
		const codPending = orders
			.filter((order) => order.paymentMethod === "cod" && order.paymentStatus !== "paid")
			.reduce((sum, order) => sum + toNumber(order.total), 0);

		res.json({
			stats: {
				totalCollected,
				totalRefunded,
				codPending,
				paidCount: orders.filter((o) => o.paymentStatus === "paid").length,
				refundedCount: orders.filter((o) => o.paymentStatus === "refunded").length,
				codCount: orders.filter((o) => o.paymentMethod === "cod").length,
			},
			orders,
		});
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

export const refundOrder = async (req, res) => {
	try {
		const order = await Order.findById(req.params.id);
		if (!order) {
			return res.status(404).json({ message: "Order not found" });
		}

		if (order.paymentMethod !== "stripe") {
			return res.status(400).json({ message: "Only Stripe-paid orders can be refunded here. Mark COD orders manually." });
		}
		if (order.paymentStatus !== "paid") {
			return res.status(400).json({ message: "Only paid orders can be refunded" });
		}
		if (!order.stripePaymentIntentId) {
			return res.status(400).json({ message: "No Stripe payment found for this order" });
		}

		const refund = await stripe.refunds.create({
			payment_intent: order.stripePaymentIntentId,
		});

		const updatedOrder = await Order.findByIdAndUpdate(
			order._id,
			{
				$set: { paymentStatus: "refunded", status: "Refunded" },
				$push: { statusHistory: { status: "Refunded", at: new Date() } },
			},
			{ new: true, strict: false }
		);

		res.json({ message: "Refund issued successfully", refundId: refund.id, order: updatedOrder });
	} catch (error) {
		console.error("Refund error:", error);
		res.status(500).json({ message: error.message || "Failed to process refund" });
	}
};

export const getAdminCustomers = async (_req, res) => {
	try {
		const [admins, users, vendors, orders] = await Promise.all([
			AdminUser.find({}).sort({ createdAt: -1 }).limit(200),
			User.find({}).sort({ createdAt: -1 }).limit(500),
			Vendor.find({}).sort({ createdAt: -1 }).limit(200),
			Order.find({}).select("user total createdAt").sort({ createdAt: -1 }),
		]);

		const customerMap = new Map();

		for (const admin of admins) {
			customerMap.set(String(admin._id), {
				id: admin._id,
				name: admin.name || "Admin",
				email: admin.email || "",
				role: "Admin",
				orderCount: 0,
				totalSpent: 0,
				lastOrderAt: null,
			});
		}

		for (const user of users) {
			customerMap.set(String(user._id), {
				id: user._id,
				name: user.name || "Customer",
				email: user.email || "",
				role: user.role === "vendor" ? "Vendor" : "User",
				orderCount: 0,
				totalSpent: 0,
				lastOrderAt: null,
				isSuspended: Boolean(user.isSuspended),
				suspensionReason: user.suspensionReason || "",
			});
		}

		for (const vendor of vendors) {
			customerMap.set(String(vendor._id), {
				id: vendor._id,
				name: vendor.storeName || "Vendor",
				email: vendor.email || "",
				role: "Vendor",
				orderCount: 0,
				totalSpent: 0,
				lastOrderAt: null,
			});
		}

		for (const order of orders) {
			const userId = order.user ? String(order.user) : null;
			if (!userId) continue;

			if (!customerMap.has(userId)) {
				customerMap.set(userId, {
					id: userId,
					name: "Customer",
					email: "",
					role: "User",
					orderCount: 0,
					totalSpent: 0,
					lastOrderAt: null,
				});
			}

			const customer = customerMap.get(userId);
			customer.orderCount += 1;
			customer.totalSpent += Number(order.total || 0);
			customer.lastOrderAt = order.createdAt;
		}

		res.json(Array.from(customerMap.values()));
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

export const getAdminAnalytics = async (_req, res) => {
	try {
		const [orders, productCount, customerCount, categoryCounts, vendorCount] = await Promise.all([
			Order.find({})
				.sort({ createdAt: -1 })
				.populate("user", "name email")
				.populate("vendor", "storeName")
				.populate("products.product", "name price category images"),
			Product.countDocuments({}),
			User.countDocuments({}),
			Product.aggregate([
				{ $group: { _id: { $ifNull: ["$category", "Uncategorized"] }, count: { $sum: 1 } } },
				{ $sort: { count: -1 } },
			]),
			Vendor.countDocuments({}),
		]);

		let totalSales = 0;

		// Bucket by actual calendar date (last 14 days) rather than weekday name,
		// so orders placed on the same weekday in different weeks don't get merged.
		const DAYS_BACK = 14;
		const revenueByDay = new Map();
		const dayKeys = [];
		for (let i = DAYS_BACK - 1; i >= 0; i -= 1) {
			const date = new Date();
			date.setHours(0, 0, 0, 0);
			date.setDate(date.getDate() - i);
			const key = date.toISOString().slice(0, 10);
			dayKeys.push(key);
			revenueByDay.set(key, 0);
		}

		for (const order of orders) {
			totalSales += Number(order.total || 0);
			const key = new Date(order.createdAt).toISOString().slice(0, 10);
			if (revenueByDay.has(key)) {
				revenueByDay.set(key, revenueByDay.get(key) + Number(order.total || 0));
			}
		}

		res.json({
			stats: {
				sales: totalSales,
				orders: orders.length,
				customers: customerCount,
				products: productCount,
				vendors: vendorCount,
			},
			revenueData: dayKeys.map((key) => ({
				day: new Date(key).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
				revenue: revenueByDay.get(key) || 0,
			})),
			categoryData: categoryCounts.map((item, index) => ({
				name: item._id,
				value: item.count,
				color: ["#F59E0B", "#3B82F6", "#10B981", "#EF4444", "#8B5CF6"][index % 5],
			})),
			recentOrders: orders.slice(0, 5),
		});
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

export const getAdminReviews = async (_req, res) => {
	try {
		const products = await Product.find({ rating: { $gt: 0 } })
			.sort({ rating: -1, updatedAt: -1 })
			.limit(100)
			.populate("vendor", "storeName");

		res.json(products);
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

export const getAdminAllReviews = async (_req, res) => {
	try {
		const reviews = await Review.find({})
			.sort({ createdAt: -1 })
			.limit(200)
			.populate("user", "name email")
			.populate({
				path: "product",
				select: "name images vendor",
				populate: { path: "vendor", select: "storeName" },
			});

		res.json(reviews);
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

export const deleteAdminReview = async (req, res) => {
	try {
		const review = await Review.findByIdAndDelete(req.params.id);
		if (!review) {
			return res.status(404).json({ message: "Review not found" });
		}

		res.json({ message: "Review removed", reviewId: req.params.id });
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

export const getAdminVendors = async (_req, res) => {
	try {
		const vendors = await Vendor.find({}).sort({ createdAt: -1 }).limit(300).select("-password");
		res.json(vendors.map(formatVendorForAdmin));
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

export const updateVendorApproval = async (req, res) => {
	try {
		const { decision, reason = "", note = "" } = req.body;
		if (!["approve", "reject"].includes(decision)) {
			return res.status(400).json({ message: "decision must be either 'approve' or 'reject'" });
		}

		const vendor = await Vendor.findById(req.params.id);
		if (!vendor) {
			return res.status(404).json({ message: "Vendor not found" });
		}

		vendor.accountStatus = decision === "approve" ? "approved" : "rejected";
		vendor.isApproved = decision === "approve";
		vendor.approvalRequest = {
			...(vendor.approvalRequest || {}),
			status: decision === "approve" ? "approved" : "rejected",
			requestedAt: vendor.approvalRequest?.requestedAt || new Date(),
			reviewedAt: new Date(),
			message: vendor.approvalRequest?.message || "",
		};
		vendor.moderation = {
			...(vendor.moderation || {}),
			reviewedBy: req.user?._id || null,
			reviewedAt: new Date(),
			rejectionReason: decision === "reject" ? String(reason || "Rejected by admin") : "",
			note: String(note || vendor.moderation?.note || ""),
		};

		if (decision === "approve") {
			vendor.moderation.suspensionReason = "";
			vendor.moderation.banReason = "";
		}

		await vendor.save();
		await createVendorNotification({
			vendorId: vendor._id,
			type: decision === "approve" ? "approval" : "rejection",
			title: decision === "approve" ? "Vendor approved" : "Vendor request rejected",
			message:
				decision === "approve"
					? "Your vendor account has been approved. You can now add products."
					: `Your vendor request was rejected${reason ? `: ${reason}` : "."}`,
			action: decision,
			metadata: { reason: reason || "", note: note || "" },
		});
		res.json({ message: `Vendor ${decision}d successfully`, vendor: formatVendorForAdmin(vendor) });
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

export const updateVendorStatus = async (req, res) => {
	try {
		const { status, reason = "", note = "" } = req.body;
		if (!allowedVendorStatuses.includes(status)) {
			return res.status(400).json({ message: "Invalid vendor status" });
		}

		const vendor = await Vendor.findById(req.params.id);
		if (!vendor) {
			return res.status(404).json({ message: "Vendor not found" });
		}

		vendor.accountStatus = status;
		vendor.isApproved = status === "approved";
		vendor.approvalRequest = {
			...(vendor.approvalRequest || {}),
			status,
			requestedAt: vendor.approvalRequest?.requestedAt || new Date(),
			reviewedAt: new Date(),
			message: vendor.approvalRequest?.message || "",
		};
		vendor.moderation = {
			...(vendor.moderation || {}),
			reviewedBy: req.user?._id || null,
			reviewedAt: new Date(),
			note: String(note || vendor.moderation?.note || ""),
		};

		if (status === "suspended") {
			vendor.moderation.suspensionReason = String(reason || "Suspended by admin");
		}
		if (status === "banned") {
			vendor.moderation.banReason = String(reason || "Banned by admin");
		}
		if (status === "approved") {
			vendor.moderation.rejectionReason = "";
			vendor.moderation.suspensionReason = "";
			vendor.moderation.banReason = "";
		}

		await vendor.save();
		const notificationType = status === "approved" ? "approval" : status === "rejected" ? "rejection" : status === "suspended" ? "suspension" : status === "banned" ? "ban" : "system";
		await createVendorNotification({
			vendorId: vendor._id,
			type: notificationType,
			title:
				status === "approved"
					? "Vendor approved"
					: status === "rejected"
						? "Vendor request rejected"
						: status === "suspended"
							? "Vendor account suspended"
							: status === "banned"
								? "Vendor account banned"
								: "Vendor status updated",
			message:
				status === "approved"
					? "Your vendor account is approved. Product creation is now enabled."
					: status === "rejected"
						? `Your vendor request was rejected${reason ? `: ${reason}` : "."}`
						: status === "suspended"
							? `Your vendor account was suspended${reason ? `: ${reason}` : "."}`
							: status === "banned"
								? `Your vendor account was banned${reason ? `: ${reason}` : "."}`
								: "Your vendor status was updated.",
			action: status,
			metadata: { reason: reason || "", note: note || "" },
		});
		res.json({ message: "Vendor status updated", vendor: formatVendorForAdmin(vendor) });
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

export const updateVendorDocumentVerification = async (req, res) => {
	try {
		const { status, note = "" } = req.body;
		if (!["verified", "rejected", "pending"].includes(status)) {
			return res.status(400).json({ message: "Invalid document verification status" });
		}

		const vendor = await Vendor.findById(req.params.id);
		if (!vendor) {
			return res.status(404).json({ message: "Vendor not found" });
		}

		vendor.verification = {
			...(vendor.verification || {}),
			documents: {
				...(vendor.verification?.documents || {}),
				status,
				reviewedAt: new Date(),
				note: String(note || ""),
			},
		};

		await vendor.save();
		await createVendorNotification({
			vendorId: vendor._id,
			type: "verification",
			title: status === "verified" ? "Documents verified" : status === "rejected" ? "Documents rejected" : "Documents under review",
			message:
				status === "verified"
					? "Your verification documents have been approved."
					: status === "rejected"
						? `Your verification documents were rejected${note ? `: ${note}` : "."}`
						: "Your verification documents are pending review.",
			action: status,
			metadata: { note: note || "" },
		});

		res.json({ message: "Document verification updated", vendor: formatVendorForAdmin(vendor) });
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

export const suspendCustomer = async (req, res) => {
	try {
		const { suspended, reason = "" } = req.body;
		if (typeof suspended !== "boolean") {
			return res.status(400).json({ message: "'suspended' boolean is required" });
		}

		const user = await User.findById(req.params.id);
		if (!user) {
			return res.status(404).json({ message: "Customer not found" });
		}

		user.isSuspended = suspended;
		user.suspensionReason = suspended ? String(reason || "Suspended by admin") : "";
		await user.save();

		res.json({
			message: suspended ? "Customer suspended" : "Customer reactivated",
			customer: { id: user._id, isSuspended: user.isSuspended, suspensionReason: user.suspensionReason },
		});
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

export const getAdminInsights = async (_req, res) => {
	try {
		const insights = await buildAdminInsights();
		res.json(insights);
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

export const streamAdminInsights = async (req, res) => {
	try {
		res.setHeader("Content-Type", "text/event-stream");
		res.setHeader("Cache-Control", "no-cache");
		res.setHeader("Connection", "keep-alive");
		res.flushHeaders?.();

		let cancelled = false;
		const pushUpdate = async () => {
			if (cancelled) return;
			try {
				const payload = await buildAdminInsights();
				res.write(`data: ${JSON.stringify(payload)}\n\n`);
			} catch (error) {
				res.write(`event: error\ndata: ${JSON.stringify({ message: error.message })}\n\n`);
			}
		};

		await pushUpdate();
		const interval = setInterval(pushUpdate, 10000);

		req.on("close", () => {
			cancelled = true;
			clearInterval(interval);
			res.end();
		});
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};
