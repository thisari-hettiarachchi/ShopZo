import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";
import Commission from "./Commission.js";
import Order from "./Order.js";

test("commission order reference resolves to the registered admin order model", () => {
  const reference = Commission.schema.path("order").options.ref;
  assert.equal(mongoose.model(reference), Order);
  assert.equal(Order.collection.name, "orders");
});

test("commission orders populate using the admin model", async (context) => {
  const order = new Order({ _id: new mongoose.Types.ObjectId(), status: "Delivered" });
  const find = context.mock.method(Order, "find", () => ({
    exec: async () => [order],
  }));
  const commission = new Commission({ order: order._id });

  await commission.populate("order", "status paymentMethod paymentStatus createdAt");

  assert.equal(find.mock.callCount(), 1);
  assert.equal(commission.order.status, "Delivered");
  assert.equal(String(commission.order._id), String(order._id));
});
