const salesService = require('../services/salesService');

class SalesController {
  async getSales(req, res) {
    try {
      const {
        page = 1,
        limit = 10,
        search = '',
        sortBy = 'date',
        sortOrder = 'desc',
        customerRegion,
        gender,
        minAge,
        maxAge,
        productCategory,
        tags,
        paymentMethod,
        startDate,
        endDate
      } = req.query;

      const filters = {
        customerRegion: customerRegion ? customerRegion.split(',') : [],
        gender: gender ? gender.split(',') : [],
        minAge: minAge ? parseInt(minAge) : null,
        maxAge: maxAge ? parseInt(maxAge) : null,
        productCategory: productCategory ? productCategory.split(',') : [],
        tags: tags ? tags.split(',') : [],
        paymentMethod: paymentMethod ? paymentMethod.split(',') : [],
        startDate: startDate || null,
        endDate: endDate || null
      };

      const result = await salesService.getSalesData({
        page: parseInt(page),
        limit: parseInt(limit),
        search,
        sortBy,
        sortOrder,
        filters
      });

      res.json(result);
    } catch (error) {
      console.error('Error in getSales:', error);
      res.status(500).json({ error: 'Internal server error', message: error.message });
    }
  }

  async getStats(req, res) {
    try {
      const { filters } = req.query;
      const stats = await salesService.getStatistics(filters ? JSON.parse(filters) : {});
      res.json(stats);
    } catch (error) {
      console.error('Error in getStats:', error);
      res.status(500).json({ error: 'Internal server error', message: error.message });
    }
  }

  async getFilterOptions(req, res) {
    try {
      const options = await salesService.getFilterOptions();
      res.json(options);
    } catch (error) {
      console.error('Error in getFilterOptions:', error);
      res.status(500).json({ error: 'Internal server error', message: error.message });
    }
  }
}

module.exports = new SalesController();