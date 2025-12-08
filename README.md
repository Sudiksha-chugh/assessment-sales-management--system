# Sales Management System - Backend

## Setup

1. Install dependencies:
```bash
npm install
```

2. Place the CSV file in `data/sales_data.csv`

3. Run development server:
```bash
npm run dev
```

## API Endpoints

### GET /api/sales
Query Parameters:
- search: string  
- page: number  
- limit: number  
- sortBy: string  
- customerRegion: comma-separated string  
- gender: comma-separated string  
- ageRange: comma-separated string  
- productCategory: comma-separated string  
- tags: comma-separated string  
- paymentMethod: comma-separated string  
- dateStart: date string  
- dateEnd: date string  

### GET /api/filter-options
Returns available filter options from dataset.
