const Sale = require('../models/Sale');

class SalesService {
  async getSalesData({ page, limit, search, sortBy, sortOrder, filters }) {
    const query = this.buildQuery(search, filters);
    const sort = this.buildSort(sortBy, sortOrder);

    // DEBUG: Log the query being executed
    console.log('=== QUERY DEBUG ===');
    console.log('Query:', JSON.stringify(query, null, 2));
    console.log('Sort:', JSON.stringify(sort, null, 2));
    console.log('Page:', page, 'Limit:', limit);

    const skip = (page - 1) * limit;

    const [sales, total] = await Promise.all([
      Sale.find(query)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Sale.countDocuments(query)
    ]);

    console.log('Results found:', sales.length, 'Total:', total);
    console.log('==================\n');

    return {
      sales,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        itemsPerPage: limit
      }
    };
  }

  buildQuery(search, filters) {
    const query = {};

    // Search
    if (search) {
      query.$or = [
        { customerName: { $regex: search, $options: 'i' } },
        { phoneNumber: { $regex: search, $options: 'i' } }
      ];
    }

    // Customer Region
    if (filters.customerRegion && filters.customerRegion.length > 0) {
      query.customerRegion = { $in: filters.customerRegion };
    }

    // Gender
    if (filters.gender && filters.gender.length > 0) {
      query.gender = { $in: filters.gender };
    }

    // Age Range
    if (filters.minAge || filters.maxAge) {
      query.age = {};
      if (filters.minAge) query.age.$gte = filters.minAge;
      if (filters.maxAge) query.age.$lte = filters.maxAge;
    }

    // Product Category
    if (filters.productCategory && filters.productCategory.length > 0) {
      query.productCategory = { $in: filters.productCategory };
    }

    // Tags (multi-select)
    if (filters.tags && filters.tags.length > 0) {
      query.tags = { $in: filters.tags };
    }

    // Payment Method
    if (filters.paymentMethod && filters.paymentMethod.length > 0) {
      query.paymentMethod = { $in: filters.paymentMethod };
    }

    // Date Range
    if (filters.startDate || filters.endDate) {
      query.date = {};
      if (filters.startDate) query.date.$gte = new Date(filters.startDate);
      if (filters.endDate) query.date.$lte = new Date(filters.endDate);
    }

    return query;
  }

  buildSort(sortBy, sortOrder) {
    const sortMap = {
      'date': 'date',
      'quantity': 'quantity',
      'customerName': 'customerName'
    };

    const field = sortMap[sortBy] || 'date';
    const order = sortOrder === 'asc' ? 1 : -1;

    return { [field]: order };
  }

  async getStatistics(filters) {
    const query = this.buildQuery('', filters);

    console.log('Stats Query:', JSON.stringify(query, null, 2));

    const stats = await Sale.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalUnits: { $sum: '$quantity' },
          totalAmount: { $sum: '$totalAmount' },
          totalDiscount: { 
            $sum: { 
              $cond: [
                { $and: [
                  { $ne: ['$totalAmount', null] },
                  { $ne: ['$finalAmount', null] }
                ]},
                { $subtract: ['$totalAmount', '$finalAmount'] },
                0
              ]
            }
          },
          recordCount: { $sum: 1 }
        }
      }
    ]);

    if (stats.length === 0) {
      return {
        totalUnits: 0,
        totalAmount: 0,
        totalDiscount: 0,
        recordCount: 0
      };
    }

    return stats[0];
  }

  async getFilterOptions() {
    const [regions, categories, tags, paymentMethods] = await Promise.all([
      Sale.distinct('customerRegion'),
      Sale.distinct('productCategory'),
      Sale.distinct('tags'),
      Sale.distinct('paymentMethod')
    ]);

    return {
      customerRegion: regions.filter(Boolean),
      gender: ['Male', 'Female', 'Other'],
      productCategory: categories.filter(Boolean),
      tags: tags.filter(Boolean),
      paymentMethod: paymentMethods.filter(Boolean)
    };
  }
}

module.exports = new SalesService();