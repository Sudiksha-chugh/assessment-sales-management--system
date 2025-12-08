const mongoose = require('mongoose');

const saleSchema = new mongoose.Schema({
  transactionId: { type: String, required: true, unique: true },
  customerId: { type: String, required: true },
  customerName: { type: String, required: true, index: true },
  phoneNumber: { type: String, required: true, index: true },
  gender: { type: String, enum: ['Male', 'Female', 'Other'] },
  age: { type: Number },
  customerRegion: { type: String, index: true },
  customerType: { type: String },
  productId: { type: String, required: true },
  productName: { type: String },
  brand: { type: String },
  productCategory: { type: String, index: true },
  tags: [{ type: String }],
  quantity: { type: Number, required: true },
  pricePerUnit: { type: Number },
  discountPercentage: { type: Number },
  totalAmount: { type: Number },
  finalAmount: { type: Number },
  date: { type: Date, required: true, index: true },
  paymentMethod: { type: String, index: true },
  orderStatus: { type: String },
  deliveryType: { type: String },
  storeId: { type: String },
  storeLocation: { type: String },
  salespersonId: { type: String },
  employeeName: { type: String }
}, {
  timestamps: true
});

// Text index for search
saleSchema.index({ customerName: 'text', phoneNumber: 'text' });

module.exports = mongoose.model('Sale', saleSchema);