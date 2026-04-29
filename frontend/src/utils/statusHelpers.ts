import type { ShiftApplication } from "../types";

export function statusLabel(status: ShiftApplication["status"]): string {
  switch (status) {
    case "under_review":
      return "Under Review";
    case "waitlisted":
      return "Waitlisted";
    case "awaiting_data":
      return "Awaiting Data";
    case "pending_cms_update":
      return "Pending CMS Update";
    case "approved":
      return "Approved";
    case "rejected":
      return "Rejected";
    default:
      return "Pending";
  }
}

export function statusClass(status: ShiftApplication["status"]): string {
  switch (status) {
    case "under_review":
      return "badge badge-blue";
    case "waitlisted":
      return "badge badge-amber";
    case "awaiting_data":
      return "badge badge-purple";
    case "approved":
      return "badge badge-green";
    case "rejected":
      return "badge badge-red";
    default:
      return "badge badge-slate";
  }
}
