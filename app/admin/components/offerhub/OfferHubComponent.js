"use client";

import React, { useEffect, useState } from "react";
import { Icon } from "@iconify/react";

const INITIAL_FORM = {
  title: "",
  description: "",
  redirectUrl: "",
  expiredDate: "",
  category: "general",
  status: "active",
  imageFile: null,
  existingImage: "",
};

export default function OfferHubComponent() {
  const [offers, setOffers] = useState([]);
  const [counts, setCounts] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    festival: 0,
  });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  // Alerts
  const [alertMessage, setAlertMessage] = useState("");
  const [alertType, setAlertType] = useState("");

  // Add/Edit modal
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [imagePreview, setImagePreview] = useState("");
  const [saving, setSaving] = useState(false);

  // Delete modal
  const [deleteId, setDeleteId] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const showAlert = (message, type = "success") => {
    setAlertMessage(message);
    setAlertType(type);
    setTimeout(() => {
      setAlertMessage("");
      setAlertType("");
    }, 4000);
  };

  const fetchOffers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter && statusFilter !== "All") {
        params.append("status", statusFilter);
      }
      const res = await fetch(`/api/offerhub/admin?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (data.success) {
        setOffers(data.data || []);
        if (data.counts) setCounts(data.counts);
      } else {
        showAlert(data.message || "Failed to fetch offers", "error");
      }
    } catch (err) {
      console.error("Error loading offer hub:", err);
      showAlert("Error loading offers", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOffers();
  }, [statusFilter]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setImagePreview("");
    setShowFormModal(true);
  };

  const openEditModal = (offer) => {
    setEditingId(offer._id);
    setForm({
      title: offer.title || "",
      description: offer.description || "",
      redirectUrl: offer.redirectUrl || "",
      expiredDate: offer.expiredDate || "",
      category: offer.category || "general",
      status: offer.status || "active",
      imageFile: null,
      existingImage: offer.image || "",
    });
    setImagePreview(offer.image || "");
    setShowFormModal(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setForm((prev) => ({ ...prev, imageFile: file }));
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      showAlert("Title and description are required", "error");
      return;
    }
    if (!editingId && !form.imageFile) {
      showAlert("Please select an offer card image", "error");
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      if (editingId) fd.append("id", editingId);
      fd.append("title", form.title.trim());
      fd.append("description", form.description.trim());
      fd.append("redirectUrl", form.redirectUrl.trim());
      fd.append("expiredDate", form.expiredDate || "");
      fd.append("category", form.category);
      fd.append("status", form.status);
      if (form.imageFile) {
        fd.append("image", form.imageFile);
      }

      const res = await fetch("/api/offerhub/admin", {
        method: editingId ? "PUT" : "POST",
        body: fd,
      });
      const result = await res.json();
      if (result.success) {
        showAlert(
          editingId ? "Offer updated successfully" : "Offer added successfully",
          "success"
        );
        setShowFormModal(false);
        fetchOffers();
      } else {
        showAlert(result.message || "Failed to save offer", "error");
      }
    } catch (err) {
      console.error("Error saving offer:", err);
      showAlert("Error saving offer", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (offer) => {
    const nextStatus = offer.status === "active" ? "inactive" : "active";
    setUpdatingId(offer._id);
    try {
      const res = await fetch("/api/offerhub/admin", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: offer._id, status: nextStatus }),
      });
      const result = await res.json();
      if (result.success) {
        setOffers((prev) =>
          prev.map((item) =>
            item._id === offer._id ? { ...item, status: nextStatus } : item
          )
        );
        showAlert(
          `Offer marked as ${nextStatus === "active" ? "Live (Active)" : "Expired (Inactive)"}`,
          "success"
        );
        fetchOffers();
      } else {
        showAlert(result.message || "Failed to update status", "error");
      }
    } catch (err) {
      console.error("Error updating offer status:", err);
      showAlert("Error updating status", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      const res = await fetch("/api/offerhub/admin", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: deleteId }),
      });
      const result = await res.json();
      if (result.success) {
        setOffers((prev) => prev.filter((item) => item._id !== deleteId));
        showAlert("Offer deleted successfully", "success");
        fetchOffers();
      } else {
        showAlert(result.message || "Failed to delete offer", "error");
      }
    } catch (err) {
      console.error("Error deleting offer:", err);
      showAlert("Error deleting offer", "error");
    } finally {
      setShowDeleteModal(false);
      setDeleteId(null);
    }
  };

  const filteredOffers = offers.filter((offer) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      (offer.title && offer.title.toLowerCase().includes(q)) ||
      (offer.description && offer.description.toLowerCase().includes(q)) ||
      (offer.redirectUrl && offer.redirectUrl.toLowerCase().includes(q))
    );
  });

  return (
    <div className="container mx-auto py-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-600 text-white rounded-lg shadow-sm">
            <Icon icon="mdi:tag-multiple-outline" className="text-2xl" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Offers Hub</h1>
            <p className="text-sm text-gray-500">
              Manage campaign offer cards, images, redirect URLs, and Live/Expired status for /offershub
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <a
            href="/offershub"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3.5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium rounded-lg transition"
          >
            <Icon icon="mdi:open-in-new" className="text-base" />
            <span>View /offershub</span>
          </a>
          <button
            onClick={openAddModal}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm transition"
          >
            <Icon icon="mdi:plus" className="text-lg" />
            <span>Add Offer</span>
          </button>
        </div>
      </div>

      {/* Alert */}
      {alertMessage && (
        <div
          className={`p-4 mb-6 rounded-lg border text-sm flex items-center justify-between ${
            alertType === "success"
              ? "bg-green-50 text-green-800 border-green-200"
              : "bg-red-50 text-red-800 border-red-200"
          }`}
        >
          <span>{alertMessage}</span>
          <button onClick={() => setAlertMessage("")}>
            <Icon icon="mdi:close" />
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-xs font-medium text-gray-500 uppercase">Total Offers</p>
          <p className="text-2xl font-bold text-gray-800 mt-1">{counts.total}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-xs font-medium text-green-600 uppercase">Live (Active)</p>
          <p className="text-2xl font-bold text-green-600 mt-1">{counts.active}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-xs font-medium text-gray-500 uppercase">Expired (Inactive)</p>
          <p className="text-2xl font-bold text-gray-600 mt-1">{counts.inactive}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-xs font-medium text-purple-600 uppercase">Festival</p>
          <p className="text-2xl font-bold text-purple-600 mt-1">{counts.festival}</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm mb-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: "All", label: `All (${counts.total})` },
            { key: "active", label: `Live (${counts.active})` },
            { key: "inactive", label: `Expired (${counts.inactive})` },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                statusFilter === tab.key
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Icon
            icon="mdi:magnify"
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"
          />
          <input
            type="text"
            placeholder="Search offers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase">
              <tr>
                <th className="py-3.5 px-4">#</th>
                <th className="py-3.5 px-4">Image</th>
                <th className="py-3.5 px-4">Title & Description</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Redirect URL</th>
                <th className="py-3.5 px-4">Expired Date</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-400">
                    Loading offers...
                  </td>
                </tr>
              ) : filteredOffers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-400">
                    No offers found. Click &ldquo;Add Offer&rdquo; to create one.
                  </td>
                </tr>
              ) : (
                filteredOffers.map((offer, idx) => {
                  const isActive = offer.status === "active";
                  return (
                    <tr key={offer._id} className="hover:bg-gray-50/60">
                      <td className="py-3 px-4 font-medium text-gray-500">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4">
                        <img
                          src={offer.image}
                          alt={offer.title}
                          className={`w-20 h-14 object-cover rounded-md border ${
                            !isActive ? "grayscale opacity-70" : ""
                          }`}
                        />
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-semibold text-gray-800">{offer.title}</div>
                        <div className="text-xs text-gray-500 line-clamp-2 mt-0.5">
                          {offer.description}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 capitalize">
                          {offer.category || "general"}
                        </span>
                      </td>
                      <td className="py-3 px-4 max-w-[200px] truncate text-xs text-blue-600">
                        {offer.redirectUrl || "-"}
                      </td>
                      <td className="py-3 px-4 text-xs text-gray-600 whitespace-nowrap">
                        {offer.expiredDate || "-"}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          onClick={() => handleToggleStatus(offer)}
                          disabled={updatingId === offer._id}
                          className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                            isActive
                              ? "bg-green-100 text-green-800 hover:bg-green-200"
                              : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                          }`}
                          title="Click to toggle Live / Expired"
                        >
                          {isActive ? "Live (Active)" : "Expired (Inactive)"}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => openEditModal(offer)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md"
                            title="Edit"
                          >
                            <Icon icon="mdi:pencil-outline" className="text-lg" />
                          </button>
                          <button
                            onClick={() => {
                              setDeleteId(offer._id);
                              setShowDeleteModal(true);
                            }}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-md"
                            title="Delete"
                          >
                            <Icon icon="mdi:trash-can-outline" className="text-lg" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showFormModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-800">
                {editingId ? "Edit Offer" : "Add New Offer"}
              </h3>
              <button
                onClick={() => setShowFormModal(false)}
                className="p-1 text-gray-400 hover:text-gray-600"
              >
                <Icon icon="mdi:close" className="text-xl" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Offer Title *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Black Friday Sale"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Description *
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="e.g. Up to 53% off + EMI from ₹1,026"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Redirect URL
                </label>
                <input
                  type="text"
                  value={form.redirectUrl}
                  onChange={(e) => setForm({ ...form, redirectUrl: e.target.value })}
                  placeholder="e.g. /combo-offers or https://..."
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-2.5 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="general">General</option>
                    <option value="festival">Festival</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-2.5 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="active">Active (Live)</option>
                    <option value="inactive">Inactive (Expired)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                    Offer Expired Date
                  </label>
                  <input
                    type="date"
                    value={form.expiredDate}
                    onChange={(e) => setForm({ ...form, expiredDate: e.target.value })}
                    className="w-full px-2.5 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Offer Card Image {editingId ? "(Optional to replace)" : "*"}
                </label>
                <p className="text-[11px] text-blue-600 font-medium mb-1.5">
                  Recommended size: 800 × 800 px (1:1 Square ratio)
                </p>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/avif"
                  onChange={handleFileChange}
                  className="w-full text-xs text-gray-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 file:font-semibold hover:file:bg-blue-100"
                />
                {imagePreview && (
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="mt-3 w-32 h-32 object-cover rounded-lg border"
                  />
                )}
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="px-4 py-2 text-xs font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg"
                >
                  {saving ? "Saving..." : editingId ? "Update Offer" : "Save Offer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-6 text-center shadow-xl">
            <h3 className="text-lg font-bold text-gray-900 mb-1">Delete Offer?</h3>
            <p className="text-xs text-gray-500 mb-5">
              This action cannot be undone. Are you sure you want to delete this offer card?
            </p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteId(null);
                }}
                className="px-4 py-2 border border-gray-300 text-gray-700 text-xs font-medium rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
