import * as React from "react";
import Backdrop from "@mui/material/Backdrop";
import Box from "@mui/material/Box";
import Modal from "@mui/material/Modal";
import Fade from "@mui/material/Fade";
import { useContext } from "react";
import { ThemeContext } from "../../../Context/ThemeContext";
import {
  X, MapPin, Tag, Clock, UserCheck, Building2, Image as ImageIcon,
} from "lucide-react";

export default function IssueModal({ issue, onClose }) {
  const { isDark } = useContext(ThemeContext);

  const style = {
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    width: "92%",
    maxWidth: 600,
    maxHeight: "85vh",
    display: "flex",
    flexDirection: "column",
    bgcolor: isDark ? "#1E1E1E" : "#FFFFFF",
    border: `1px solid ${isDark ? "#333333" : "#E5E7EB"}`,
    boxShadow: isDark
      ? "0 24px 48px -12px rgba(0, 0, 0, 0.7)"
      : "0 24px 48px -12px rgba(0, 0, 0, 0.12)",
    borderRadius: "14px",
    outline: "none",
    overflow: "hidden",
  };

  const statusColors = {
    pending: isDark
      ? "text-amber-300 bg-amber-500/15 border-amber-500/30"
      : "text-amber-800 bg-amber-50 border-amber-200",
    inprogress: isDark
      ? "text-blue-300 bg-blue-500/15 border-blue-500/30"
      : "text-blue-800 bg-blue-50 border-blue-200",
    resolved: isDark
      ? "text-emerald-300 bg-emerald-500/15 border-emerald-500/30"
      : "text-emerald-800 bg-emerald-50 border-emerald-200",
  };

  return (
    <Modal
      aria-labelledby="issue-modal-title"
      open={!!issue}
      onClose={onClose}
      closeAfterTransition
      slots={{ backdrop: Backdrop }}
      slotProps={{
        backdrop: {
          timeout: 300,
          sx: {
            backgroundColor: "rgba(0, 0, 0, 0.65)",
            backdropFilter: "blur(4px)",
          },
        },
      }}
    >
      <Fade in={!!issue}>
        <Box sx={style}>
          {/* Fixed Header */}
          <div
            className={`flex items-start justify-between gap-4 px-6 py-4 border-b flex-shrink-0 ${
              isDark ? "bg-[#1E1E1E] border-[#333333]" : "bg-white border-gray-100"
            }`}
          >
            <div className="min-w-0 flex-1">
              <h2
                id="issue-modal-title"
                className={`text-lg font-bold leading-snug tracking-tight ${
                  isDark ? "text-gray-100" : "text-gray-900"
                }`}
              >
                {issue?.title}
              </h2>
              <p
                className={`text-xs mt-1 font-medium ${
                  isDark ? "text-gray-400" : "text-gray-500"
                }`}
              >
                #{issue?._id?.slice(-5)} ·{" "}
                {issue?.createdAt
                  ? new Date(issue.createdAt).toLocaleDateString("en-US", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })
                  : "Unknown date"}
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label="Close modal"
              className={`flex-shrink-0 p-1.5 rounded-lg transition-colors ${
                isDark
                  ? "text-gray-400 hover:text-white hover:bg-[#2A2A2A]"
                  : "text-gray-400 hover:text-gray-800 hover:bg-gray-100"
              }`}
            >
              <X size={18} />
            </button>
          </div>

          {/* Scrollable Body with Sleek Scrollbar */}
          <div
            className={`flex-1 overflow-y-auto px-6 py-5 space-y-5 ${
              isDark ? "custom-scrollbar-dark text-gray-200" : "custom-scrollbar text-gray-700"
            }`}
          >
            {/* Description */}
            {issue?.description && (
              <div>
                <span
                  className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${
                    isDark ? "text-gray-400" : "text-gray-500"
                  }`}
                >
                  Description
                </span>
                <p
                  className={`text-sm leading-relaxed ${
                    isDark ? "text-gray-300" : "text-gray-700"
                  }`}
                >
                  {issue.description}
                </p>
              </div>
            )}

            {/* Info Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Category */}
              <div>
                <span
                  className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${
                    isDark ? "text-gray-400" : "text-gray-500"
                  }`}
                >
                  Category
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md border ${
                    isDark
                      ? "bg-[#2A2A2A] border-[#3E3E3E] text-gray-200"
                      : "bg-gray-100 border-gray-200 text-gray-700"
                  }`}
                >
                  <Tag size={11} className="opacity-70" />
                  {issue?.category}
                </span>
              </div>

              {/* Status */}
              <div>
                <span
                  className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${
                    isDark ? "text-gray-400" : "text-gray-500"
                  }`}
                >
                  Status
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md border ${
                    statusColors[issue?.status] || statusColors.pending
                  }`}
                >
                  <Clock size={11} className="opacity-80" />
                  {issue?.status === "inprogress"
                    ? "In Progress"
                    : issue?.status?.charAt(0).toUpperCase() + issue?.status?.slice(1)}
                </span>
              </div>

              {/* Department & Employee */}
              {issue?.assigned_department && (
                <>
                  <div>
                    <span
                      className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${
                        isDark ? "text-gray-400" : "text-gray-500"
                      }`}
                    >
                      Department
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md border ${
                        isDark
                          ? "bg-[#2A2A2A] border-[#3E3E3E] text-gray-200"
                          : "bg-gray-100 border-gray-200 text-gray-700"
                      }`}
                    >
                      <Building2 size={11} className="opacity-70" />
                      {issue.assigned_department}
                    </span>
                  </div>
                  <div>
                    <span
                      className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${
                        isDark ? "text-gray-400" : "text-gray-500"
                      }`}
                    >
                      Assigned Employee
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md border ${
                        isDark
                          ? "bg-[#2A2A2A] border-[#3E3E3E] text-gray-200"
                          : "bg-gray-100 border-gray-200 text-gray-700"
                      }`}
                    >
                      <UserCheck size={11} className="opacity-70" />
                      {issue.assigned_department_employee}
                    </span>
                  </div>
                </>
              )}

              {/* Location */}
              {issue?.address && (
                <div className="sm:col-span-2">
                  <span
                    className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${
                      isDark ? "text-gray-400" : "text-gray-500"
                    }`}
                  >
                    Location
                  </span>
                  <div
                    className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md border ${
                      isDark
                        ? "bg-[#2A2A2A] border-[#3E3E3E] text-gray-200"
                        : "bg-gray-100 border-gray-200 text-gray-700"
                    }`}
                  >
                    <MapPin size={11} className="opacity-70 flex-shrink-0" />
                    <span>{issue.address}</span>
                  </div>
                </div>
              )}

              {/* Coordinates */}
              {issue?.latitude && issue?.longitude && (
                <div className="sm:col-span-2">
                  <span
                    className={`block text-xs font-semibold uppercase tracking-wider mb-1 ${
                      isDark ? "text-gray-400" : "text-gray-500"
                    }`}
                  >
                    Coordinates
                  </span>
                  <p
                    className={`text-xs font-mono font-medium ${
                      isDark ? "text-gray-300" : "text-gray-700"
                    }`}
                  >
                    {issue.latitude}, {issue.longitude}
                  </p>
                </div>
              )}
            </div>

            {/* Photo Evidence */}
            {issue?.photo && (
              <div>
                <span
                  className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider mb-2 ${
                    isDark ? "text-gray-400" : "text-gray-500"
                  }`}
                >
                  <ImageIcon size={12} className="opacity-70" />
                  Photo Evidence
                </span>
                <div
                  className={`rounded-xl overflow-hidden border ${
                    isDark ? "border-[#333333] bg-[#141414]" : "border-gray-200 bg-gray-50"
                  }`}
                >
                  <img
                    src={issue.photo}
                    alt="Issue photo evidence"
                    className="w-full max-h-80 object-cover"
                  />
                </div>
              </div>
            )}

            {/* Duplicate Count Alert */}
            {issue?.report_count > 1 && (
              <div
                className={`px-4 py-3 rounded-xl border flex items-center gap-2 ${
                  isDark
                    ? "bg-amber-500/10 border-amber-500/25 text-amber-300"
                    : "bg-amber-50 border-amber-200 text-amber-800"
                }`}
              >
                <span className="text-xs font-semibold">
                  ⚡ {issue.report_count} citizens have reported this issue
                </span>
              </div>
            )}
          </div>

          {/* Fixed Footer */}
          <div
            className={`px-6 py-3.5 border-t flex-shrink-0 ${
              isDark ? "bg-[#1E1E1E] border-[#333333]" : "bg-white border-gray-100"
            }`}
          >
            <button
              onClick={onClose}
              className={`w-full py-2.5 text-sm font-semibold rounded-lg border transition-all ${
                isDark
                  ? "border-[#3E3E3E] bg-[#262626] text-gray-200 hover:bg-[#303030] hover:border-[#4E4E4E]"
                  : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              Close
            </button>
          </div>
        </Box>
      </Fade>
    </Modal>
  );
}
