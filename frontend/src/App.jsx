import React, { useState, useEffect, useRef } from "react";
import { ChevronDown, Search, Info, Copy, RefreshCw } from "lucide-react";

/**
 * SalesManagementSystem - connected frontend
 * Replaces previous App.jsx; keeps UI intact while adding full search/filter/sort/pagination
 *
 * - Backend expected response:
 * {
 *   sales: [...],
 *   pagination: { currentPage, totalPages, totalItems, itemsPerPage }
 * }
 *
 * - Query params sent:
 *   page, search, customerRegion, gender, ageRange, productCategory, tags, paymentMethod, dateStart, dateEnd, sortBy
 */

const PER_PAGE = 10;

const SalesManagementSystem = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const debounceRef = useRef(null);

  const [filters, setFilters] = useState({
    customerRegion: [], // multi-select
    gender: [], // multi-select
    ageRange: "", // single select or range label
    productCategory: [], // multi-select
    tags: [], // multi-select
    paymentMethod: [], // multi-select
    dateStart: "",
    dateEnd: "",
    sortBy: "customerName" // customerName | dateDesc | quantityDesc | amountDesc
  });

  const [transactions, setTransactions] = useState([]);
  const [stats, setStats] = useState({
    totalUnitsSold: 0,
    totalAmount: "₹0",
    totalDiscount: "₹0"
  });

  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: PER_PAGE
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // debounce the search input so backend isn't hit on every keystroke
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setCurrentPage(1); // reset to first page when search changes
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [searchQuery]);

  // Build and call backend API
  const fetchSales = async (page = currentPage) => {
    setLoading(true);
    setError(null);

    try {
      // prepare params - multi-select arrays become comma separated
      const q = new URLSearchParams({
        page,
        limit: PER_PAGE,
        search: debouncedSearch || ""
      });

      if (filters.customerRegion.length) q.set("customerRegion", filters.customerRegion.join(","));
      if (filters.gender.length) q.set("gender", filters.gender.join(","));
      if (filters.ageRange) q.set("ageRange", filters.ageRange);
      if (filters.productCategory.length) q.set("productCategory", filters.productCategory.join(","));
      if (filters.tags.length) q.set("tags", filters.tags.join(","));
      if (filters.paymentMethod.length) q.set("paymentMethod", filters.paymentMethod.join(","));
      if (filters.dateStart) q.set("dateStart", filters.dateStart);
      if (filters.dateEnd) q.set("dateEnd", filters.dateEnd);
      if (filters.sortBy) q.set("sortBy", filters.sortBy);

      const url = `http://localhost:5001/api/sales?${q.toString()}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Server returned ${res.status}`);

      const data = await res.json();

      // map backend response shape safely
      const salesArray = Array.isArray(data.sales) ? data.sales : [];
      setTransactions(salesArray);

      // Stats: compute if provided, otherwise derive from data
      // If backend provides aggregated totals use them; else compute from salesArray
      if (typeof data.totalUnitsSold !== "undefined" || typeof data.totalAmount !== "undefined" || typeof data.totalDiscount !== "undefined") {
        setStats({
          totalUnitsSold: data.totalUnitsSold || 0,
          totalAmount: typeof data.totalAmount !== "undefined" ? `₹${data.totalAmount}` : "₹0",
          totalDiscount: typeof data.totalDiscount !== "undefined" ? `₹${data.totalDiscount}` : "₹0"
        });
      } else {
        // derive
        const totalUnits = salesArray.reduce((s, it) => s + (Number(it.quantity) || 0), 0);
        const totalAmount = salesArray.reduce((s, it) => s + (Number(it.finalAmount) || 0), 0);
        setStats({
          totalUnitsSold: totalUnits,
          totalAmount: `₹${Math.round(totalAmount)}`,
          totalDiscount: `₹0`
        });
      }

      // pagination
      const pag = data.pagination || {};
      setPagination({
        currentPage: pag.currentPage || page,
        totalPages: pag.totalPages || Math.max(1, Math.ceil((pag.totalItems || salesArray.length) / PER_PAGE)),
        totalItems: pag.totalItems || salesArray.length,
        itemsPerPage: pag.itemsPerPage || PER_PAGE
      });
    } catch (err) {
      console.error(err);
      setError(err.message || "Unknown error");
      setTransactions([]);
      setPagination({ currentPage: 1, totalPages: 1, totalItems: 0, itemsPerPage: PER_PAGE });
    } finally {
      setLoading(false);
    }
  };

  // Initial + whenever filters/search/pagination change
  useEffect(() => {
    // fetch when debounced search changes or filters change
    setCurrentPage(1);
    fetchSales(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, filters]);

  // fetch when currentPage changes (and not due to debouncedSearch/filters effect resetting it)
  useEffect(() => {
    fetchSales(currentPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage]);

  // generic handler for single-value selects (like ageRange)
  const handleSingleChange = (field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };

  // multi-select handler for <select multiple>
  const handleMultiSelect = (e, field) => {
    const selected = Array.from(e.target.selectedOptions).map(o => o.value);
    setFilters(prev => ({ ...prev, [field]: selected }));
    setCurrentPage(1);
  };

  // toggle for tag chips or checkboxes (not used here but useful)
  const toggleArrayValue = (field, value) => {
    setFilters(prev => {
      const arr = prev[field] || [];
      const exists = arr.includes(value);
      return { ...prev, [field]: exists ? arr.filter(x => x !== value) : [...arr, value] };
    });
    setCurrentPage(1);
  };

  const resetFilters = () => {
    setFilters({
      customerRegion: [],
      gender: [],
      ageRange: "",
      productCategory: [],
      tags: [],
      paymentMethod: [],
      dateStart: "",
      dateEnd: "",
      sortBy: "customerName"
    });
    setSearchQuery("");
    setCurrentPage(1);
  };

  // Pagination nav helpers
  const goToPage = (p) => {
    const pageNum = Math.max(1, Math.min(p, pagination.totalPages || 1));
    setCurrentPage(pageNum);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSortChange = (e) => {
    setFilters(prev => ({ ...prev, sortBy: e.target.value }));
    setCurrentPage(1);
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="w-56 bg-white border-r border-gray-200 flex flex-col">
        {/* (kept same markup as before; omitted here for brevity in this block - you can reuse your original sidebar code) */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
              V
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-semibold text-sm text-gray-900">Vault</div>
                  <div className="text-xs text-gray-500">Anurag Yadav</div>
                </div>
                <ChevronDown className="w-4 h-4 text-gray-400" />
              </div>
            </div>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto py-4 px-3">
          {/* reuse your nav links... */}
          <div className="space-y-1">
            <a href="#" className="flex items-center gap-3 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-md transition-colors">Dashboard</a>
            <a href="#" className="flex items-center gap-3 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-md transition-colors">Nexus</a>
            <a href="#" className="flex items-center gap-3 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-md transition-colors">Intake</a>
            {/* shortened for brevity */}
          </div>
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold text-gray-900">Sales Management System</h1>
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Name, Phone no."
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent w-64"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Filters and Stats */}
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center gap-3 mb-4 flex-wrap">
            <button
              className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
              onClick={resetFilters}
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            {/* multi-select for customerRegion */}
            <select multiple value={filters.customerRegion} onChange={(e) => handleMultiSelect(e, "customerRegion")} className="px-3 py-2 text-sm border rounded-lg">
              <option value="North">North</option>
              <option value="South">South</option>
              <option value="East">East</option>
              <option value="West">West</option>
              <option value="Central">Central</option>
            </select>

            <select multiple value={filters.gender} onChange={(e) => handleMultiSelect(e, "gender")} className="px-3 py-2 text-sm border rounded-lg">
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>

            <select value={filters.ageRange} onChange={(e) => handleSingleChange("ageRange", e.target.value)} className="px-3 py-2 text-sm border rounded-lg">
              <option value="">Age Range</option>
              <option value="18-25">18-25</option>
              <option value="26-35">26-35</option>
              <option value="36-45">36-45</option>
              <option value="46+">46+</option>
            </select>

            <select multiple value={filters.productCategory} onChange={(e) => handleMultiSelect(e, "productCategory")} className="px-3 py-2 text-sm border rounded-lg">
              <option value="Clothing">Clothing</option>
              <option value="Electronics">Electronics</option>
              <option value="Beauty">Beauty</option>
              <option value="Food">Food</option>
            </select>

            <select multiple value={filters.tags} onChange={(e) => handleMultiSelect(e, "tags")} className="px-3 py-2 text-sm border rounded-lg">
              <option value="beauty">beauty</option>
              <option value="organic">organic</option>
              <option value="makeup">makeup</option>
              <option value="smart">smart</option>
              <option value="portable">portable</option>
            </select>

            <select multiple value={filters.paymentMethod} onChange={(e) => handleMultiSelect(e, "paymentMethod")} className="px-3 py-2 text-sm border rounded-lg">
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
              <option value="UPI">UPI</option>
              <option value="Net Banking">Net Banking</option>
              <option value="Wallet">Wallet</option>
            </select>

            <div className="flex items-center gap-2 ml-2">
              <input type="date" value={filters.dateStart} onChange={(e) => handleSingleChange("dateStart", e.target.value)} className="px-3 py-2 text-sm border rounded-lg" />
              <input type="date" value={filters.dateEnd} onChange={(e) => handleSingleChange("dateEnd", e.target.value)} className="px-3 py-2 text-sm border rounded-lg" />
            </div>

            <div className="ml-auto">
              <select value={filters.sortBy} onChange={handleSortChange} className="px-3 py-2 text-sm border rounded-lg">
                <option value="customerName">Sort by: Customer Name (A–Z)</option>
                <option value="dateDesc">Sort by: Date (Newest)</option>
                <option value="quantityDesc">Sort by: Quantity (High → Low)</option>
                <option value="amountDesc">Sort by: Final Amount (High → Low)</option>
              </select>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="flex gap-4">
            <div className="bg-white border border-gray-200 rounded-lg px-4 py-3 min-w-[180px]">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm text-gray-600">Total units sold</span>
                <Info className="w-3 h-3 text-gray-400" />
              </div>
              <div className="text-2xl font-semibold text-gray-900">{stats.totalUnitsSold ?? 0}</div>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg px-4 py-3 min-w-[200px]">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm text-gray-600">Total Amount</span>
                <Info className="w-3 h-3 text-gray-400" />
              </div>
              <div className="text-2xl font-semibold text-gray-900">{stats.totalAmount}</div>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg px-4 py-3 min-w-[200px]">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm text-gray-600">Total Discount</span>
                <Info className="w-3 h-3 text-gray-400" />
              </div>
              <div className="text-2xl font-semibold text-gray-900">{stats.totalDiscount}</div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200 sticky top-0">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Transaction ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone Number</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Gender</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Age</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer Region</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product Category</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Brand</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price per unit</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Final amount</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {transactions?.map((transaction, idx) => (
                <tr key={transaction._id || idx} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{transaction.transactionId}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{new Date(transaction.date).toLocaleDateString()}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{transaction.customerId}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{transaction.customerName}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{transaction.phoneNumber}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{transaction.gender}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{transaction.age}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{transaction.customerRegion}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{transaction.productCategory}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{transaction.brand}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{transaction.quantity}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">₹{transaction.pricePerUnit}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">₹{transaction.finalAmount}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {loading && (
            <div className="p-4 text-center text-sm text-gray-500">Loading...</div>
          )}

          {error && (
            <div className="p-4 text-center text-sm text-red-600">Error: {error}</div>
          )}
        </div>

        {/* Pagination */}
        <div className="bg-white border-t border-gray-200 px-6 py-4 flex items-center justify-between">
          <div className="text-sm text-gray-600">
            Showing page {pagination.currentPage} of {pagination.totalPages} — {pagination.totalItems} items
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => goToPage(pagination.currentPage - 1)}
              disabled={pagination.currentPage <= 1}
              className="px-3 py-1 border rounded disabled:opacity-50"
            >
              Previous
            </button>

            {/* page numbers (small range) */}
            {Array.from({ length: Math.min(5, pagination.totalPages) }).map((_, i) => {
              const pageNumber = Math.max(1, Math.min(pagination.totalPages, pagination.currentPage - 2 + i));
              return (
                <button
                  key={pageNumber}
                  onClick={() => goToPage(pageNumber)}
                  className={`w-8 h-8 flex items-center justify-center rounded ${pageNumber === pagination.currentPage ? "bg-gray-900 text-white" : "hover:bg-gray-100"}`}
                >
                  {pageNumber}
                </button>
              );
            })}

            <button
              onClick={() => goToPage(pagination.currentPage + 1)}
              disabled={pagination.currentPage >= pagination.totalPages}
              className="px-3 py-1 border rounded disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SalesManagementSystem;
