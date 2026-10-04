import React, { useState, useEffect, useContext, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search, Eye, RefreshCw, Play, CheckCircle,
  Clock, AlertTriangle, MapPin, Calendar, Users, Tag,
  ChevronLeft, ChevronRight, X, Building2, UserCheck,
} from "lucide-react";
import { ThemeContext } from "../../../Context/ThemeContext";
import { API_BACKEND_URL } from "../../../config";
import IssueModal from "./IssueModal";
import toast from "react-hot-toast";

export default function IssuesList({ dept: dept = [] }) {
  const { isDark } = useContext(ThemeContext);
  const navigate = useNavigate();

  const [Departments, setDepartments] = useState(dept || []);
  const [loading, setLoading] = useState(false);
  const [issues, setIssues] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [rowsPerPage] = useState(10);

  const [stats, setStats] = useState({ total: 0, pending: 0, inprogress: 0, resolved: 0 });
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [selectedIssue, setSelectedIssue] = useState(null);
  const [InProgressLoading, setInProgressLoading] = useState(false);
  const [modalIssue, setModalIssue] = useState(null);
  const [selectedDept, setSelectedDept] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState("");

  useEffect(() => {
    setDepartments(dept || []);
  }, [dept]);

  const Spinner = () => (
    <div className={`${isDark ? "bg-[#1E1E1E]" : "bg-white"} min-h-[320px] flex items-center justify-center`}>
      <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  const SmallSpinner = () => (
    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
  );

  // ── Fetch Paginated Issues from Backend ──
  const fetchPaginatedIssues = useCallback(
    async (targetPage = 1, customParams = {}) => {
      setLoading(true);
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");

      if (!token) {
        setLoading(false);
        toast.error("Login Required");
        navigate("/login");
        return;
      }

      const querySearch = customParams.search !== undefined ? customParams.search : searchInput;
      const queryStatus = customParams.status !== undefined ? customParams.status : statusFilter;
      const queryCategory = customParams.category !== undefined ? customParams.category : categoryFilter;

      const params = new URLSearchParams({
        page: targetPage.toString(),
        limit: rowsPerPage.toString(),
        status: queryStatus,
        category: queryCategory,
        search: querySearch.trim(),
      });

      try {
        const response = await fetch(`${API_BACKEND_URL}/api/admin/issues/paginated?${params}`, {
          method: "GET",
          headers: {
            authorization: token,
            "Content-Type": "application/json",
          },
        });

        const data = await response.json();
        if (data.ok) {
          setIssues(data.issues || []);
          setTotalCount(data.totalCount || 0);
          setTotalPages(data.totalPages || 1);
          setPage(data.currentPage || targetPage);
          if (data.stats) {
            setStats(data.stats);
          }
        } else {
          toast.error(data.error || "Failed to load issues");
        }
      } catch (err) {
        console.error("Error fetching paginated issues:", err);
        toast.error("Network error while loading issues");
      } finally {
        setLoading(false);
      }
    },
    [searchInput, statusFilter, categoryFilter, rowsPerPage, navigate]
  );

  // Initial & Filter Trigger
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPaginatedIssues(1, { search: searchInput, status: statusFilter, category: categoryFilter });
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput, statusFilter, categoryFilter]);

  const handleChangeStatus = async (issue) => {
    if (!issue.assigned_employee_finished) {
      toast.error(`${issue.assigned_department_employee || "Assigned employee"} has not finished their job yet`);
      return;
    }

    const deptmt = Departments.find((d) => d.name === issue.assigned_department);
    if (!deptmt) {
      toast.error("Department not found!");
      return;
    }

    const employee = deptmt.employees?.find((emp) => emp.name === issue.assigned_department_employee);
    if (!employee) {
      toast.error("Employee not found!");
      return;
    }

    try {
      const res = await fetch(`${API_BACKEND_URL}/api/admin/issues/changeToResolved/${issue._id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          departmentName: issue.assigned_department,
          employeeEmail: employee.email,
        }),
      });

      const data = await res.json();
      if (data.ok) {
        toast.success("Issue resolved successfully");
        fetchPaginatedIssues(page);
      } else {
        toast.error(data.error || "Failed to resolve issue");
      }
    } catch (e) {
      toast.error("Network error resolving issue");
    }
  };

  const handleAssign = async () => {
    if (!selectedDept || !selectedEmployee) {
      toast.error("Please select both department and employee.");
      return;
    }
    const deptmt = Departments.find((d) => d.name === selectedDept);
    if (!deptmt) {
      toast.error("Department not found!");
      return;
    }

    const employee = deptmt.employees?.find((emp) => emp.name === selectedEmployee);
    if (!employee) {
      toast.error("Employee not found!");
      return;
    }

    try {
      const res = await fetch(`${API_BACKEND_URL}/api/admin/issues/assign/${modalIssue._id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          departmentName: selectedDept,
          employeeEmail: employee.email,
        }),
      });

      const data = await res.json();
      if (data.ok) {
        toast.success("Assigned successfully");
        setModalIssue(null);
        setSelectedDept("");
        setSelectedEmployee("");
        fetchPaginatedIssues(page);
      } else {
        toast.error(data.error || "Failed to assign issue");
      }
    } catch (e) {
      toast.error("Network error while assigning");
    }
  };

  const getStatusInfo = (status) => {
    const statusMap = {
      pending: {
        label: "Pending",
        icon: Clock,
        color: isDark ? "text-amber-400" : "text-amber-700",
        bgColor: isDark ? "bg-amber-500/10" : "bg-amber-50",
        borderColor: isDark ? "border-amber-500/20" : "border-amber-200",
      },
      inprogress: {
        label: "In Progress",
        icon: AlertTriangle,
        color: isDark ? "text-blue-400" : "text-blue-700",
        bgColor: isDark ? "bg-blue-500/10" : "bg-blue-50",
        borderColor: isDark ? "border-blue-500/20" : "border-blue-200",
      },
      resolved: {
        label: "Resolved",
        icon: CheckCircle,
        color: isDark ? "text-emerald-400" : "text-emerald-700",
        bgColor: isDark ? "bg-emerald-500/10" : "bg-emerald-50",
        borderColor: isDark ? "border-emerald-500/20" : "border-emerald-200",
      },
    };
    return statusMap[status] || statusMap.pending;
  };

  const handleDepartmentChange = (deptName) => {
    setSelectedDept(deptName);
    setSelectedEmployee("");
  };

  const categories = ["Roads", "Lighting", "Sanitation", "Parks", "Water", "Other"];

  const inputClasses = isDark
    ? "bg-[#141414] border-[#383838] text-gray-100 placeholder-gray-500 focus:border-blue-500"
    : "bg-white border-gray-200 text-gray-900 placeholder-gray-400 focus:border-blue-500";

  const goToPage = (newPage) => {
    if (newPage < 1 || newPage > totalPages || newPage === page) return;
    fetchPaginatedIssues(newPage);
  };

  // Generate clean pagination range
  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;
    let start = Math.max(1, page - 2);
    let end = Math.min(totalPages, start + maxVisible - 1);

    if (end - start < maxVisible - 1) {
      start = Math.max(1, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  };

  return (
    <div
      className={`rounded-2xl border transition-colors ${
        isDark ? "bg-[#1E1E1E] border-[#333333] text-gray-100" : "bg-white border-gray-200 text-gray-900 shadow-sm"
      }`}
    >
      {/* ── Header ── */}
      <div className={`px-6 pt-6 pb-5 border-b ${isDark ? "border-[#333333]" : "border-gray-100"}`}>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Issues Management</h2>
            <p className={`text-xs mt-1 ${isDark ? "text-gray-400" : "text-gray-500"}`}>
              Displaying server-paginated civic reports ({totalCount} total issues)
            </p>
          </div>
          <button
            onClick={() => fetchPaginatedIssues(page)}
            className={`p-2.5 rounded-xl border transition-all ${
              isDark
                ? "border-[#3E3E3E] bg-[#262626] text-gray-300 hover:text-white hover:bg-[#303030]"
                : "border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-50 shadow-sm"
            }`}
            title="Refresh current page"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          </button>
        </div>

        {/* ── Summary Stats ── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
          <div
            className={`px-4 py-3 rounded-xl border ${
              isDark ? "bg-amber-500/10 border-amber-500/20" : "bg-amber-50/80 border-amber-100"
            }`}
          >
            <div className={`text-xs font-semibold uppercase tracking-wider ${isDark ? "text-amber-400" : "text-amber-700"}`}>
              Pending
            </div>
            <div className={`text-xl font-bold mt-0.5 ${isDark ? "text-amber-300" : "text-amber-800"}`}>
              {stats.pending}
            </div>
          </div>
          <div
            className={`px-4 py-3 rounded-xl border ${
              isDark ? "bg-blue-500/10 border-blue-500/20" : "bg-blue-50/80 border-blue-100"
            }`}
          >
            <div className={`text-xs font-semibold uppercase tracking-wider ${isDark ? "text-blue-400" : "text-blue-700"}`}>
              In Progress
            </div>
            <div className={`text-xl font-bold mt-0.5 ${isDark ? "text-blue-300" : "text-blue-800"}`}>
              {stats.inprogress}
            </div>
          </div>
          <div
            className={`px-4 py-3 rounded-xl border ${
              isDark ? "bg-emerald-500/10 border-emerald-500/20" : "bg-emerald-50/80 border-emerald-100"
            }`}
          >
            <div className={`text-xs font-semibold uppercase tracking-wider ${isDark ? "text-emerald-400" : "text-emerald-700"}`}>
              Resolved
            </div>
            <div className={`text-xl font-bold mt-0.5 ${isDark ? "text-emerald-300" : "text-emerald-800"}`}>
              {stats.resolved}
            </div>
          </div>
        </div>

        {/* ── Filters & Search ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="lg:col-span-2">
            <div className="relative">
              <Search
                size={15}
                className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${
                  isDark ? "text-gray-500" : "text-gray-400"
                }`}
              />
              <input
                type="text"
                placeholder="Search by title, description, employee, address..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className={`w-full pl-9 pr-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${inputClasses}`}
              />
            </div>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={`w-full px-3 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${inputClasses}`}
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="inprogress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className={`w-full px-3 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${inputClasses}`}
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat.toLowerCase()}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Issues Table ── */}
      <div className="overflow-x-auto">
        {loading ? (
          <Spinner />
        ) : (
          <>
            {/* Table Header */}
            <div
              className={`hidden sm:grid grid-cols-12 gap-4 px-6 py-3 text-xs font-semibold uppercase tracking-wider ${
                isDark
                  ? "bg-[#181818] text-gray-400 border-b border-[#2E2E2E]"
                  : "bg-gray-50 text-gray-500 border-b border-gray-100"
              }`}
            >
              <div className="col-span-5">Issue Details</div>
              <div className="col-span-2">Status</div>
              <div className="col-span-2">Category</div>
              <div className="col-span-2">Reports</div>
              <div className="col-span-1 text-right">Actions</div>
            </div>

            {/* Issue Rows */}
            {issues.length === 0 ? (
              <div
                className={`px-6 py-16 text-center text-sm ${
                  isDark ? "text-gray-400" : "text-gray-500"
                }`}
              >
                No issues found matching your filters.
              </div>
            ) : (
              <div className={`divide-y ${isDark ? "divide-[#2E2E2E]" : "divide-gray-100"}`}>
                {issues.map((issue) => {
                  const statusInfo = getStatusInfo(issue.status);
                  const StatusIcon = statusInfo.icon;

                  return (
                    <div
                      key={issue._id}
                      onClick={() => setSelectedIssue(issue)}
                      className={`grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-4 px-6 py-4 items-center cursor-pointer transition-colors ${
                        isDark ? "hover:bg-[#262626]" : "hover:bg-gray-50/80"
                      }`}
                    >
                      {/* Issue Details */}
                      <div className="sm:col-span-5 min-w-0">
                        <h3
                          className={`text-base font-semibold truncate ${
                            isDark ? "text-gray-100" : "text-gray-900"
                          }`}
                        >
                          {issue.title}
                        </h3>
                        {issue.description && (
                          <p
                            className={`text-sm mt-0.5 line-clamp-1 ${
                              isDark ? "text-gray-400" : "text-gray-500"
                            }`}
                          >
                            {issue.description}
                          </p>
                        )}
                        <div className="flex items-center gap-3.5 mt-2">
                          {issue.address && (
                            <div
                              className={`flex items-center gap-1 text-xs ${
                                isDark ? "text-gray-400" : "text-gray-500"
                              }`}
                            >
                              <MapPin size={13} className="opacity-75 flex-shrink-0" />
                              <span className="truncate max-w-[170px]">{issue.address}</span>
                            </div>
                          )}
                          <div
                            className={`flex items-center gap-1 text-xs ${
                              isDark ? "text-gray-400" : "text-gray-500"
                            }`}
                          >
                            <Calendar size={13} className="opacity-75 flex-shrink-0" />
                            <span>
                              {issue.createdAt
                                ? new Date(issue.createdAt).toLocaleDateString("en-US", {
                                    month: "short",
                                    day: "numeric",
                                    year: "numeric",
                                  })
                                : "Unknown date"}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Status */}
                      <div className="sm:col-span-2">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md border ${
                            statusInfo.bgColor
                          } ${statusInfo.borderColor} ${statusInfo.color}`}
                        >
                          <StatusIcon size={12} />
                          {statusInfo.label}
                        </span>
                      </div>

                      {/* Category */}
                      <div className="sm:col-span-2">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-md border ${
                            isDark
                              ? "bg-[#2A2A2A] border-[#3E3E3E] text-gray-300"
                              : "bg-gray-100 border-gray-200 text-gray-700"
                          }`}
                        >
                          <Tag size={10} className="opacity-70" />
                          {issue.category}
                        </span>
                      </div>

                      {/* Reports */}
                      <div className="sm:col-span-2">
                        {issue.report_count > 1 ? (
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md border ${
                              isDark
                                ? "bg-amber-500/15 border-amber-500/30 text-amber-300"
                                : "bg-amber-50 border-amber-200 text-amber-800"
                            }`}
                          >
                            ⚡ {issue.report_count} reports
                          </span>
                        ) : (
                          <span className={`text-xs ${isDark ? "text-gray-500" : "text-gray-400"}`}>
                            1 report
                          </span>
                        )}
                      </div>

                      {/* Actions */}
                      <div
                        className="sm:col-span-1 flex items-center justify-end gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {issue.status === "pending" && (
                          <button
                            onClick={() => {
                              setModalIssue(issue);
                              setSelectedDept("");
                              setSelectedEmployee("");
                            }}
                            title="Assign to employee"
                            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                          >
                            Assign
                          </button>
                        )}

                        {issue.status === "inprogress" && (
                          <button
                            onClick={() => handleChangeStatus(issue)}
                            title="Resolve issue"
                            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                          >
                            Resolve
                          </button>
                        )}

                        {issue.status === "resolved" && (
                          <span className="text-emerald-500" title="Completed">
                            <CheckCircle size={18} />
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* ── Assign Modal ── */}
        {modalIssue && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div
              className={`w-full max-w-md rounded-2xl shadow-2xl border overflow-hidden ${
                isDark ? "bg-[#1E1E1E] border-[#333333] text-gray-100" : "bg-white border-gray-200 text-gray-900"
              }`}
            >
              {/* Modal Header */}
              <div
                className={`flex items-center justify-between px-5 py-4 border-b ${
                  isDark ? "border-[#333333] bg-[#1E1E1E]" : "border-gray-100 bg-white"
                }`}
              >
                <div>
                  <h2 className="text-base font-semibold tracking-tight">Assign Issue</h2>
                  <p className={`text-xs mt-0.5 ${isDark ? "text-gray-400" : "text-gray-500"}`}>
                    Select department & employee
                  </p>
                </div>
                <button
                  onClick={() => {
                    setInProgressLoading(false);
                    setModalIssue(null);
                    setSelectedDept("");
                    setSelectedEmployee("");
                  }}
                  className={`p-1.5 rounded-lg transition-colors ${
                    isDark ? "text-gray-400 hover:text-white hover:bg-[#2A2A2A]" : "text-gray-400 hover:text-gray-900 hover:bg-gray-100"
                  }`}
                >
                  <X size={16} />
                </button>
              </div>

              {/* Modal Issue Preview */}
              <div
                className={`mx-5 mt-4 px-4 py-3 rounded-lg border ${
                  isDark ? "bg-[#262626] border-[#383838]" : "bg-gray-50 border-gray-200"
                }`}
              >
                <p className="text-sm font-semibold truncate">{modalIssue.title}</p>
                <p className={`text-xs mt-1 font-medium ${isDark ? "text-gray-400" : "text-gray-500"}`}>
                  Category: <span className="font-semibold text-blue-500">{modalIssue.category}</span>
                </p>
              </div>

              {/* Modal Body */}
              <div className="px-5 pt-4 pb-5 space-y-4">
                {/* Department Dropdown */}
                <div>
                  <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${isDark ? "text-gray-400" : "text-gray-600"}`}>
                    <Building2 size={12} className="inline mr-1 -mt-0.5" />
                    Department
                  </label>
                  <select
                    value={selectedDept}
                    onChange={(e) => handleDepartmentChange(e.target.value)}
                    className={`w-full px-3 py-2.5 text-sm rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500/30 ${inputClasses}`}
                  >
                    <option value="">Select Department</option>
                    {Departments.map((d) => (
                      <option key={d.name} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Employee Dropdown */}
                {selectedDept && (
                  <div>
                    <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${isDark ? "text-gray-400" : "text-gray-600"}`}>
                      <UserCheck size={12} className="inline mr-1 -mt-0.5" />
                      Assign Employee
                    </label>
                    <select
                      value={selectedEmployee}
                      onChange={(e) => setSelectedEmployee(e.target.value)}
                      className={`w-full px-3 py-2.5 text-sm rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500/30 ${inputClasses}`}
                    >
                      <option value="">Select Employee</option>
                      {Departments.find((d) =>
                        d.name.toLowerCase().includes(selectedDept.toLowerCase())
                      )?.employees?.map((emp) => (
                        <option key={emp._id} value={emp.name}>
                          {emp.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Buttons */}
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => {
                      setInProgressLoading(false);
                      setModalIssue(null);
                      setSelectedDept("");
                      setSelectedEmployee("");
                    }}
                    className={`flex-1 px-4 py-2.5 text-sm font-semibold rounded-lg border transition-colors ${
                      isDark
                        ? "border-[#3E3E3E] bg-[#262626] text-gray-200 hover:bg-[#303030]"
                        : "border-gray-300 text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={async () => {
                      setInProgressLoading(true);
                      await handleAssign();
                      setInProgressLoading(false);
                    }}
                    disabled={InProgressLoading}
                    className="flex-1 px-4 py-2.5 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    {InProgressLoading ? <SmallSpinner /> : "Assign & Start"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Server-Side Pagination Bar ── */}
        {totalPages > 1 && (
          <div
            className={`flex flex-col sm:flex-row items-center justify-between gap-3 px-6 py-4 border-t ${
              isDark ? "border-[#2E2E2E]" : "border-gray-100"
            }`}
          >
            <p className={`text-xs ${isDark ? "text-gray-400" : "text-gray-500"}`}>
              Showing {(page - 1) * rowsPerPage + 1}–{Math.min(page * rowsPerPage, totalCount)} of {totalCount} issues
            </p>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => goToPage(page - 1)}
                disabled={page === 1 || loading}
                className={`p-2 rounded-lg border transition-all disabled:opacity-30 disabled:cursor-not-allowed ${
                  isDark
                    ? "border-[#3E3E3E] bg-[#262626] text-gray-300 hover:bg-[#303030] hover:text-white"
                    : "border-gray-200 text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                }`}
                title="Previous Page"
              >
                <ChevronLeft size={14} />
              </button>

              {getPageNumbers().map((pNum) => (
                <button
                  key={pNum}
                  onClick={() => goToPage(pNum)}
                  disabled={loading}
                  className={`min-w-[32px] h-8 text-xs font-semibold rounded-lg border transition-all ${
                    page === pNum
                      ? "bg-blue-600 border-blue-600 text-white shadow-sm"
                      : isDark
                      ? "border-[#3E3E3E] bg-[#262626] text-gray-300 hover:bg-[#303030] hover:text-white"
                      : "border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {pNum}
                </button>
              ))}

              <button
                onClick={() => goToPage(page + 1)}
                disabled={page === totalPages || loading}
                className={`p-2 rounded-lg border transition-all disabled:opacity-30 disabled:cursor-not-allowed ${
                  isDark
                    ? "border-[#3E3E3E] bg-[#262626] text-gray-300 hover:bg-[#303030] hover:text-white"
                    : "border-gray-200 text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                }`}
                title="Next Page"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}

        {/* Issue Detail Modal */}
        <IssueModal
          issue={selectedIssue}
          onClose={() => setSelectedIssue(null)}
          departments={Departments}
        />
      </div>
    </div>
  );
}
