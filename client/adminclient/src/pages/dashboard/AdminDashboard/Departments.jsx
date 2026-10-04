import React, { useEffect, useState, useContext } from "react";
import { ThemeContext } from "../../../Context/ThemeContext";
import { API_BACKEND_URL } from "../../../config";
import {
  Building2,
  Users,
  UserPlus,
  User,
  Mail,
  Phone,
  Lock,
  Trash2,
  X,
  Search,
  Tag,
  ShieldAlert,
  Lightbulb,
  Droplets,
  Car,
  Trees,
  HelpCircle,
  CheckCircle,
} from "lucide-react";
import toast from "react-hot-toast";

const departmentCategoryMap = new Map([
  ["Roads Department", ["roads", "traffic", "potholes", "sidewalks"]],
  ["Street Lighting Department", ["lighting", "streetlights", "public lamps", "signal lights"]],
  ["Sanitation Department", ["sanitation", "garbage", "waste", "sewage", "cleanliness"]],
  ["Parks & Recreation Department", ["parks", "recreation", "gardens", "playgrounds", "green spaces"]],
  ["Traffic Management Department", ["traffic", "parking", "signals", "congestion", "road safety"]],
  ["Water & Utilities Department", ["water", "utilities", "sewage", "leakage", "pipes"]],
  ["General Issues Department", ["other", "miscellaneous", "public grievances", "citizen complaints"]],
]);

const getDeptIcon = (name = "") => {
  const lower = name.toLowerCase();
  if (lower.includes("light")) return <Lightbulb size={20} className="text-amber-400" />;
  if (lower.includes("sanitation") || lower.includes("waste")) return <Trash2 size={20} className="text-emerald-400" />;
  if (lower.includes("park") || lower.includes("recreation")) return <Trees size={20} className="text-green-400" />;
  if (lower.includes("traffic") || lower.includes("road")) return <Car size={20} className="text-blue-400" />;
  if (lower.includes("water") || lower.includes("utilit")) return <Droplets size={20} className="text-cyan-400" />;
  if (lower.includes("general")) return <HelpCircle size={20} className="text-purple-400" />;
  return <Building2 size={20} className="text-blue-400" />;
};

const Departments = ({ dept = [] }) => {
  const [departments, setDepartments] = useState(dept || []);
  const [searchQuery, setSearchQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedDept, setSelectedDept] = useState(null);
  const [employeeForm, setEmployeeForm] = useState({ name: "", email: "", password: "", phone: "" });
  const [addEmployeeLoading, setAddEmployeeLoading] = useState(false);
  const [deleteEmployeeLoading, setDeleteEmployeeLoading] = useState(false);
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const [currentEmployees, setCurrentEmployees] = useState([]);
  const [activeDeptForView, setActiveDeptForView] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState({ open: false, empId: null, empName: "" });

  const { isDark } = useContext(ThemeContext);

  useEffect(() => {
    setDepartments(dept || []);
  }, [dept]);

  const totalEmployees = departments.reduce((acc, d) => acc + (d.employees?.length || 0), 0);

  const filteredDepartments = departments.filter((d) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;
    const matchesName = d.name?.toLowerCase().includes(query);
    const matchesHead = d.head?.toLowerCase().includes(query);
    const categories = departmentCategoryMap.get(d.name) || [];
    const matchesCategory = categories.some((c) => c.toLowerCase().includes(query));
    return matchesName || matchesHead || matchesCategory;
  });

  const SmallSpinner = () => (
    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
  );

  const openAddEmployeeModal = (deptName) => {
    setSelectedDept(deptName);
    setEmployeeForm({ name: "", email: "", password: "", phone: "" });
    setModalOpen(true);
  };

  const openShowEmployeesModal = (department) => {
    setActiveDeptForView(department);
    setCurrentEmployees(department.employees || []);
    setShowEmployeeModal(true);
  };

  const handleChange = (e) => {
    setEmployeeForm({ ...employeeForm, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedDept) return;
    setAddEmployeeLoading(true);

    try {
      const res = await fetch(`${API_BACKEND_URL}/api/admin/AddEmployees`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...employeeForm, departmentName: selectedDept }),
      });
      if (!res.ok) throw new Error("Failed to add employee");

      const resData = await res.json();
      const newEmp = resData.employee || { ...employeeForm, _id: Date.now().toString() };

      toast.success(`${employeeForm.name} added to ${selectedDept}`);
      setModalOpen(false);

      setDepartments((prev) =>
        prev.map((d) => {
          if (d.name === selectedDept) {
            return { ...d, employees: [...(d.employees || []), newEmp] };
          }
          return d;
        })
      );
    } catch (err) {
      toast.error(err.message || "Failed to add employee");
    } finally {
      setAddEmployeeLoading(false);
    }
  };

  const handleDeleteEmployee = async () => {
    const token = localStorage.getItem("token") || sessionStorage.getItem("token");
    setDeleteEmployeeLoading(true);

    try {
      const res = await fetch(`${API_BACKEND_URL}/api/admin/DeleteEmployee/${confirmDelete.empId}`, {
        method: "DELETE",
        headers: {
          authorization: token,
        },
      });
      if (!res.ok) throw new Error("Failed to delete employee");

      setDepartments((prev) =>
        prev.map((d) => {
          if (d.employees?.some((e) => e._id === confirmDelete.empId)) {
            return { ...d, employees: d.employees.filter((e) => e._id !== confirmDelete.empId) };
          }
          return d;
        })
      );

      setCurrentEmployees((prev) => prev.filter((e) => e._id !== confirmDelete.empId));
      toast.success("Employee removed successfully");
      setConfirmDelete({ open: false, empId: null, empName: "" });
    } catch (err) {
      toast.error(err.message || "Failed to remove employee");
    } finally {
      setDeleteEmployeeLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* ── Header & Stats Bar ── */}
      <div
        className={`p-6 rounded-2xl border transition-colors ${
          isDark ? "bg-[#1E1E1E] border-[#333333]" : "bg-white border-gray-200 shadow-sm"
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className={`text-2xl font-bold tracking-tight ${isDark ? "text-gray-100" : "text-gray-900"}`}>
              Departments Management
            </h1>
            <p className={`text-sm mt-1 ${isDark ? "text-gray-400" : "text-gray-500"}`}>
              Monitor civic divisions, assigned problem domains, and active personnel.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`px-4 py-2 rounded-xl border flex items-center gap-2.5 ${
                isDark ? "bg-[#262626] border-[#383838]" : "bg-gray-50 border-gray-200"
              }`}
            >
              <Building2 size={16} className={isDark ? "text-blue-400" : "text-blue-600"} />
              <div>
                <span className={`text-xs block ${isDark ? "text-gray-400" : "text-gray-500"}`}>Departments</span>
                <span className={`text-sm font-bold ${isDark ? "text-gray-100" : "text-gray-900"}`}>
                  {departments.length}
                </span>
              </div>
            </div>

            <div
              className={`px-4 py-2 rounded-xl border flex items-center gap-2.5 ${
                isDark ? "bg-[#262626] border-[#383838]" : "bg-gray-50 border-gray-200"
              }`}
            >
              <Users size={16} className={isDark ? "text-emerald-400" : "text-emerald-600"} />
              <div>
                <span className={`text-xs block ${isDark ? "text-gray-400" : "text-gray-500"}`}>Active Staff</span>
                <span className={`text-sm font-bold ${isDark ? "text-gray-100" : "text-gray-900"}`}>
                  {totalEmployees}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Search Filter */}
        <div className="mt-5 relative">
          <Search
            size={16}
            className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${
              isDark ? "text-gray-400" : "text-gray-400"
            }`}
          />
          <input
            type="text"
            placeholder="Search departments, heads, or problem categories..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
              isDark
                ? "bg-[#141414] border-[#383838] text-gray-100 placeholder-gray-500 focus:border-blue-500"
                : "bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:bg-white"
            }`}
          />
        </div>
      </div>

      {/* ── Departments Grid ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredDepartments.map((deptItem) => {
          const categories = departmentCategoryMap.get(deptItem.name) || [];
          const staffCount = deptItem.employees?.length || 0;

          return (
            <div
              key={deptItem.name}
              className={`flex flex-col justify-between rounded-2xl border transition-all duration-200 hover:border-blue-500/50 ${
                isDark
                  ? "bg-[#1E1E1E] border-[#333333] shadow-lg shadow-black/20"
                  : "bg-white border-gray-200 shadow-sm hover:shadow-md"
              }`}
            >
              <div className="p-5">
                {/* Header */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 border ${
                        isDark ? "bg-[#262626] border-[#383838]" : "bg-blue-50 border-blue-100 text-blue-600"
                      }`}
                    >
                      {getDeptIcon(deptItem.name)}
                    </div>
                    <div className="min-w-0">
                      <h3
                        className={`text-base font-bold tracking-tight truncate ${
                          isDark ? "text-gray-100" : "text-gray-900"
                        }`}
                      >
                        {deptItem.name}
                      </h3>
                      <span className={`text-xs ${isDark ? "text-gray-400" : "text-gray-500"}`}>
                        {staffCount} {staffCount === 1 ? "staff member" : "staff members"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Head Details Pill */}
                <div
                  className={`p-3 rounded-xl border mb-4 space-y-1.5 ${
                    isDark ? "bg-[#181818] border-[#2E2E2E]" : "bg-gray-50 border-gray-100"
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs">
                    <User size={13} className={isDark ? "text-gray-400" : "text-gray-500"} />
                    <span className={`font-medium ${isDark ? "text-gray-300" : "text-gray-700"}`}>
                      Head: <span className="font-semibold">{deptItem.head || "Not Assigned"}</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <Mail size={13} className={isDark ? "text-gray-400" : "text-gray-500"} />
                    <span className={`truncate ${isDark ? "text-gray-400" : "text-gray-600"}`}>
                      {deptItem.email || "No email"}
                    </span>
                  </div>
                </div>

                {/* Categories */}
                <div>
                  <span
                    className={`block text-[11px] font-semibold uppercase tracking-wider mb-2 ${
                      isDark ? "text-gray-400" : "text-gray-500"
                    }`}
                  >
                    Handled Issues
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {categories.map((cat, index) => (
                      <span
                        key={index}
                        className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md border ${
                          isDark
                            ? "bg-[#282828] border-[#383838] text-gray-300"
                            : "bg-gray-100 border-gray-200 text-gray-700"
                        }`}
                      >
                        <Tag size={9} className="opacity-60" />
                        {cat}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div
                className={`p-4 border-t flex items-center gap-2.5 ${
                  isDark ? "bg-[#181818] border-[#2E2E2E]" : "bg-gray-50/70 border-gray-100"
                }`}
              >
                <button
                  onClick={() => openAddEmployeeModal(deptItem.name)}
                  className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg border transition-all flex items-center justify-center gap-1.5 ${
                    isDark
                      ? "border-[#3E3E3E] bg-[#262626] text-gray-200 hover:bg-[#303030] hover:border-[#4E4E4E]"
                      : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50 shadow-sm"
                  }`}
                >
                  <UserPlus size={14} />
                  Add Staff
                </button>

                <button
                  onClick={() => openShowEmployeesModal(deptItem)}
                  className="flex-1 py-2 px-3 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-all flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Users size={14} />
                  View Team ({staffCount})
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredDepartments.length === 0 && (
        <div
          className={`p-12 text-center rounded-2xl border ${
            isDark ? "bg-[#1E1E1E] border-[#333333]" : "bg-white border-gray-200"
          }`}
        >
          <Building2 size={40} className={`mx-auto mb-3 ${isDark ? "text-gray-600" : "text-gray-400"}`} />
          <h3 className={`text-base font-semibold ${isDark ? "text-gray-200" : "text-gray-800"}`}>
            No departments found
          </h3>
          <p className={`text-xs mt-1 ${isDark ? "text-gray-500" : "text-gray-400"}`}>
            Try adjusting your search keywords to find the desired department.
          </p>
        </div>
      )}

      {/* ── Add Employee Modal ── */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div
            className={`w-full max-w-md rounded-2xl shadow-2xl border overflow-hidden ${
              isDark ? "bg-[#1E1E1E] border-[#333333] text-gray-100" : "bg-white border-gray-200 text-gray-900"
            }`}
          >
            {/* Modal Header */}
            <div
              className={`flex items-center justify-between px-6 py-4 border-b ${
                isDark ? "bg-[#1E1E1E] border-[#333333]" : "bg-white border-gray-100"
              }`}
            >
              <div>
                <h3 className="text-base font-bold tracking-tight">Add Staff Member</h3>
                <p className={`text-xs mt-0.5 ${isDark ? "text-gray-400" : "text-gray-500"}`}>
                  Assign new employee to <span className="font-semibold text-blue-500">{selectedDept}</span>
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className={`p-1.5 rounded-lg transition-colors ${
                  isDark ? "text-gray-400 hover:text-white hover:bg-[#2A2A2A]" : "text-gray-400 hover:text-gray-900 hover:bg-gray-100"
                }`}
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${isDark ? "text-gray-400" : "text-gray-600"}`}>
                  Full Name
                </label>
                <div className="relative">
                  <User size={15} className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? "text-gray-500" : "text-gray-400"}`} />
                  <input
                    type="text"
                    name="name"
                    placeholder="e.g. Rahul Sharma"
                    value={employeeForm.name}
                    onChange={handleChange}
                    required
                    className={`w-full pl-9 pr-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                      isDark
                        ? "bg-[#141414] border-[#383838] text-gray-100 placeholder-gray-600 focus:border-blue-500"
                        : "bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:bg-white"
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${isDark ? "text-gray-400" : "text-gray-600"}`}>
                  Email Address
                </label>
                <div className="relative">
                  <Mail size={15} className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? "text-gray-500" : "text-gray-400"}`} />
                  <input
                    type="email"
                    name="email"
                    placeholder="e.g. rahul@city.gov"
                    value={employeeForm.email}
                    onChange={handleChange}
                    required
                    className={`w-full pl-9 pr-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                      isDark
                        ? "bg-[#141414] border-[#383838] text-gray-100 placeholder-gray-600 focus:border-blue-500"
                        : "bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:bg-white"
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${isDark ? "text-gray-400" : "text-gray-600"}`}>
                  Initial Password
                </label>
                <div className="relative">
                  <Lock size={15} className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? "text-gray-500" : "text-gray-400"}`} />
                  <input
                    type="password"
                    name="password"
                    placeholder="••••••••"
                    value={employeeForm.password}
                    onChange={handleChange}
                    required
                    className={`w-full pl-9 pr-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                      isDark
                        ? "bg-[#141414] border-[#383838] text-gray-100 placeholder-gray-600 focus:border-blue-500"
                        : "bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:bg-white"
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${isDark ? "text-gray-400" : "text-gray-600"}`}>
                  Phone Number
                </label>
                <div className="relative">
                  <Phone size={15} className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? "text-gray-500" : "text-gray-400"}`} />
                  <input
                    type="text"
                    name="phone"
                    placeholder="e.g. +91 9876543210"
                    value={employeeForm.phone}
                    onChange={handleChange}
                    required
                    className={`w-full pl-9 pr-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                      isDark
                        ? "bg-[#141414] border-[#383838] text-gray-100 placeholder-gray-600 focus:border-blue-500"
                        : "bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:bg-white"
                    }`}
                  />
                </div>
              </div>

              {/* Form Actions */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className={`flex-1 py-2.5 text-sm font-semibold rounded-lg border transition-all ${
                    isDark
                      ? "border-[#3E3E3E] bg-[#262626] text-gray-200 hover:bg-[#303030]"
                      : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addEmployeeLoading}
                  className="flex-1 py-2.5 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                >
                  {addEmployeeLoading ? <SmallSpinner /> : "Add Employee"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Show Employees Modal ── */}
      {showEmployeeModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div
            className={`w-full max-w-lg rounded-2xl shadow-2xl border flex flex-col max-h-[85vh] overflow-hidden ${
              isDark ? "bg-[#1E1E1E] border-[#333333] text-gray-100" : "bg-white border-gray-200 text-gray-900"
            }`}
          >
            {/* Header */}
            <div
              className={`flex items-center justify-between px-6 py-4 border-b flex-shrink-0 ${
                isDark ? "bg-[#1E1E1E] border-[#333333]" : "bg-white border-gray-100"
              }`}
            >
              <div>
                <h3 className="text-base font-bold tracking-tight">
                  {activeDeptForView?.name} Team
                </h3>
                <p className={`text-xs mt-0.5 ${isDark ? "text-gray-400" : "text-gray-500"}`}>
                  {currentEmployees.length} registered personnel
                </p>
              </div>
              <button
                onClick={() => setShowEmployeeModal(false)}
                className={`p-1.5 rounded-lg transition-colors ${
                  isDark ? "text-gray-400 hover:text-white hover:bg-[#2A2A2A]" : "text-gray-400 hover:text-gray-900 hover:bg-gray-100"
                }`}
              >
                <X size={16} />
              </button>
            </div>

            {/* Scrollable list */}
            <div
              className={`flex-1 overflow-y-auto p-6 space-y-3 ${
                isDark ? "custom-scrollbar-dark" : "custom-scrollbar"
              }`}
            >
              {currentEmployees.length > 0 ? (
                currentEmployees.map((emp) => {
                  const initials = emp.name
                    ? emp.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .toUpperCase()
                        .slice(0, 2)
                    : "ST";

                  return (
                    <div
                      key={emp._id}
                      className={`p-4 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                        isDark
                          ? "bg-[#181818] border-[#2E2E2E] hover:border-[#3E3E3E]"
                          : "bg-gray-50 border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                            isDark ? "bg-blue-600/20 text-blue-400 border border-blue-500/30" : "bg-blue-100 text-blue-700"
                          }`}
                        >
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <h4 className={`text-sm font-semibold truncate ${isDark ? "text-gray-100" : "text-gray-900"}`}>
                            {emp.name}
                          </h4>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                            <span className="truncate">{emp.email}</span>
                            {emp.phone && <span>· {emp.phone}</span>}
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() =>
                          setConfirmDelete({ open: true, empId: emp._id, empName: emp.name })
                        }
                        title="Remove employee"
                        className={`p-2 rounded-lg transition-colors flex-shrink-0 ${
                          isDark
                            ? "text-gray-400 hover:text-red-400 hover:bg-red-950/30"
                            : "text-gray-400 hover:text-red-600 hover:bg-red-50"
                        }`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-8">
                  <Users size={32} className={`mx-auto mb-2 ${isDark ? "text-gray-600" : "text-gray-400"}`} />
                  <p className={`text-sm font-medium ${isDark ? "text-gray-300" : "text-gray-700"}`}>
                    No staff members assigned yet
                  </p>
                  <p className={`text-xs mt-1 ${isDark ? "text-gray-500" : "text-gray-400"}`}>
                    Click "Add Staff" on the department card to register employees.
                  </p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div
              className={`px-6 py-3.5 border-t flex-shrink-0 flex justify-end ${
                isDark ? "bg-[#1E1E1E] border-[#333333]" : "bg-white border-gray-100"
              }`}
            >
              <button
                onClick={() => setShowEmployeeModal(false)}
                className={`px-5 py-2 text-sm font-semibold rounded-lg border transition-all ${
                  isDark
                    ? "border-[#3E3E3E] bg-[#262626] text-gray-200 hover:bg-[#303030]"
                    : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Confirm Delete Modal ── */}
      {confirmDelete.open && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div
            className={`w-full max-w-sm rounded-2xl shadow-2xl border p-6 text-center ${
              isDark ? "bg-[#1E1E1E] border-[#333333] text-gray-100" : "bg-white border-gray-200 text-gray-900"
            }`}
          >
            <div className="w-12 h-12 rounded-full bg-red-500/15 border border-red-500/30 text-red-500 flex items-center justify-center mx-auto mb-4">
              <ShieldAlert size={24} />
            </div>

            <h3 className="text-base font-bold">Remove Staff Member</h3>
            <p className={`text-xs mt-1.5 leading-relaxed ${isDark ? "text-gray-400" : "text-gray-600"}`}>
              Are you sure you want to remove <span className="font-semibold text-red-400">{confirmDelete.empName}</span> from department duties? This action cannot be undone.
            </p>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setConfirmDelete({ open: false, empId: null, empName: "" })}
                className={`flex-1 py-2.5 text-xs font-semibold rounded-lg border transition-all ${
                  isDark
                    ? "border-[#3E3E3E] bg-[#262626] text-gray-200 hover:bg-[#303030]"
                    : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteEmployee}
                disabled={deleteEmployeeLoading}
                className="flex-1 py-2.5 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
              >
                {deleteEmployeeLoading ? <SmallSpinner /> : "Yes, Remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Departments;
