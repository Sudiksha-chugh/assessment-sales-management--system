const fs = require('fs');
const csv = require('csv-parser');
const Sale = require('../models/Sale');

async function importCSV(filePath) {
  const sales = [];

  return new Promise((resolve, reject) => {
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (row) => {
        sales.push({
          transactionId: row['Transaction ID'] || row.transactionId,
          customerId: row['Customer ID'] || row.customerId,
          customerName: row['Customer Name'] || row.customerName,
          phoneNumber: row['Phone Number'] || row.phoneNumber,
          gender: row['Gender'] || row.gender,
          age: parseInt(row['Age'] || row.age) || null,
          customerRegion: row['Customer Region'] || row.customerRegion,
          customerType: row['Customer Type'] || row.customerType,
          productId: row['Product ID'] || row.productId,
          productName: row['Product Name'] || row.productName,
          brand: row['Brand'] || row.brand,
          productCategory: row['Product Category'] || row.productCategory,
          tags: (row['Tags'] || row.tags || '').split(',').map(t => t.trim()).filter(Boolean),
          quantity: parseInt(row['Quantity'] || row.quantity) || 0,
          pricePerUnit: parseFloat(row['Price per Unit'] || row.pricePerUnit) || 0,
          discountPercentage: parseFloat(row['Discount Percentage'] || row.discountPercentage) || 0,
          totalAmount: parseFloat(row['Total Amount'] || row.totalAmount) || 0,
          finalAmount: parseFloat(row['Final Amount'] || row.finalAmount) || 0,
          date: new Date(row['Date'] || row.date),
          paymentMethod: row['Payment Method'] || row.paymentMethod,
          orderStatus: row['Order Status'] || row.orderStatus,
          deliveryType: row['Delivery Type'] || row.deliveryType,
          storeId: row['Store ID'] || row.storeId,
          storeLocation: row['Store Location'] || row.storeLocation,
          salespersonId: row['Salesperson ID'] || row.salespersonId,
          employeeName: row['Employee Name'] || row.employeeName
        });
      })
      .on('end', async () => {
        try {
          await Sale.insertMany(sales, { ordered: false });
          console.log(`Successfully imported ${sales.length} records`);
          resolve(sales.length);
        } catch (error) {
          console.error('Error importing data:', error);
          reject(error);
        }
      })
      .on('error', reject);
  });
}

module.exports = { importCSV };
```

#### **8. backend/.env**
```
PORT=5000
MONGODB_URI=mongodb+srv://your-username:your-password@cluster.mongodb.net/sales-management?retryWrites=true&w=majority
NODE_ENV=development