const mongoose = require('mongoose');
const fs = require('fs');
const csv = require('csv-parser');
const Sale = require('./models/Sale');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/sales-management', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => {
  console.log('Connected to MongoDB');
  importData();
})
.catch(err => {
  console.error('MongoDB connection error:', err);
  process.exit(1);
});

function importData() {
  const sales = [];
  let headersPrinted = false;
  
  fs.createReadStream('./data/sales_data.csv')
    .pipe(csv())
    .on('data', (row) => {
      // Print headers from first row
      if (!headersPrinted) {
        console.log('\n=== CSV Import Started ===\n');
        headersPrinted = true;
      }

      // Map ALL CSV columns to schema fields
      const saleData = {
        transactionId: row['Transaction ID'],
        date: new Date(row['Date']),
        customerId: row['Customer ID'],
        customerName: row['Customer Name'],
        phoneNumber: row['Phone Number'],
        gender: row['Gender'],
        age: parseInt(row['Age']) || 0,
        customerRegion: row['Customer Region'],
        customerType: row['Customer Type'],
        productId: row['Product ID'],
        productName: row['Product Name'],
        brand: row['Brand'],
        productCategory: row['Product Category'],
        tags: row['Tags'] ? row['Tags'].split(',').map(t => t.trim()) : [],
        quantity: parseInt(row['Quantity']) || 0,
        pricePerUnit: parseFloat(row['Price per Unit']) || 0,
        discountPercentage: parseFloat(row['Discount Percentage']) || 0,
        totalAmount: parseFloat(row['Total Amount']) || 0,
        finalAmount: parseFloat(row['Final Amount']) || 0,
        paymentMethod: row['Payment Method'],
        orderStatus: row['Order Status'],
        deliveryType: row['Delivery Type'],
        storeId: row['Store ID'],
        storeLocation: row['Store Location'],
        salespersonId: row['Salesperson ID'],
        employeeName: row['Employee Name']
      };

      sales.push(saleData);
    })
    .on('end', async () => {
      console.log(`\nRead ${sales.length} rows from CSV`);
      console.log('\nFirst record:');
      console.log(JSON.stringify(sales[0], null, 2));
      
      try {
        await Sale.deleteMany({});
        console.log('\n✓ Cleared existing sales data');
        
        // Insert in batches for better performance
        const batchSize = 1000;
        for (let i = 0; i < sales.length; i += batchSize) {
          const batch = sales.slice(i, i + batchSize);
          await Sale.insertMany(batch);
          console.log(`✓ Inserted batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(sales.length / batchSize)} (${i + batch.length}/${sales.length} records)`);
        }
        
        console.log(`\n✅ Successfully imported ${sales.length} sales records!\n`);
        
        process.exit(0);
      } catch (error) {
        console.error('\n❌ Error inserting data:', error.message);
        console.error('\nFailed record example:');
        console.error(JSON.stringify(sales[0], null, 2));
        process.exit(1);
      }
    })
    .on('error', (error) => {
      console.error('Error reading CSV:', error);
      process.exit(1);
    });
}