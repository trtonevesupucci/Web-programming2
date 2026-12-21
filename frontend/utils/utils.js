let Utils = {
  datatable: function (table_id, columns, data, pageLength = 10, order = [[0, "desc"]]) {
    if ($.fn.dataTable.isDataTable("#" + table_id)) {
      $("#" + table_id).DataTable().destroy();
      $("#" + table_id).empty();
    }
    $("#" + table_id).DataTable({
      data: data,
      columns: columns,
      pageLength: pageLength,
      order: order,
      autoWidth: false,
      lengthMenu: [5, 10, 25, 50, 100]
    });
  },

  parseJwt: function (token) {
    if (!token) return null;
    try {
      let payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      let json = decodeURIComponent(
        atob(payload)
          .split("")
          .map(function (c) {
            return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
          })
          .join("")
      );
      return JSON.parse(json);
    } catch (e) {
      return null;
    }
  },

  escape: function (value) {
    if (value === null || value === undefined) return "";
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  money: function (value) {
    return "$" + parseFloat(value || 0).toFixed(2);
  },

  date: function (value) {
    if (!value) return "";
    return String(value).split(" ")[0];
  },

  dateTime: function (value) {
    if (!value) return "";
    return String(value).substring(0, 16);
  },

  time: function (value) {
    if (!value) return "";
    return String(value).substring(0, 5);
  },

  today: function () {
    let now = new Date();
    return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
  },

  capitalize: function (value) {
    if (!value) return "";
    return value.charAt(0).toUpperCase() + value.slice(1);
  },

  statusBadge: function (status) {
    let classes = {
      pending: "text-bg-warning",
      confirmed: "text-bg-info",
      preparing: "text-bg-primary",
      ready: "text-bg-secondary",
      delivered: "text-bg-success",
      completed: "text-bg-success",
      cancelled: "text-bg-danger"
    };
    return '<span class="badge ' + (classes[status] || "text-bg-light") + '">' + Utils.escape(Utils.capitalize(status)) + "</span>";
  },

  roleBadge: function (role) {
    let classes = { admin: "text-bg-danger", staff: "text-bg-info", customer: "text-bg-secondary" };
    return '<span class="badge ' + (classes[role] || "text-bg-light") + '">' + Utils.escape(role) + "</span>";
  },

  statusOptions: function (statuses, selected) {
    return statuses
      .map(function (status) {
        return '<option value="' + status + '"' + (status === selected ? " selected" : "") + ">" + Utils.capitalize(status) + "</option>";
      })
      .join("");
  },

  timeOptions: function (selected) {
    let html = "";
    for (let hour = Constants.OPENING_HOUR; hour <= Constants.CLOSING_HOUR; hour++) {
      ["00", "30"].forEach(function (minutes) {
        if (hour === Constants.CLOSING_HOUR && minutes === "30") return;
        let value = String(hour).padStart(2, "0") + ":" + minutes;
        html += '<option value="' + value + '"' + (value === selected ? " selected" : "") + ">" + value + "</option>";
      });
    }
    return html;
  },

  formToObject: function (form) {
    return Object.fromEntries(new FormData(form).entries());
  },

  errorMessage: function (xhr, fallback) {
    return (xhr && xhr.responseJSON && (xhr.responseJSON.error || xhr.responseJSON.message)) || fallback || "Something went wrong";
  },

  showError: function (xhr, fallback) {
    if (xhr && xhr.handled) return;
    toastr.error(Utils.errorMessage(xhr, fallback));
  },

  confirm: function (message, onConfirm, buttonLabel) {
    $("#confirm-modal-body").html(message);
    $("#confirm-modal-ok")
      .text(buttonLabel || "Confirm")
      .off("click")
      .on("click", function () {
        $("#confirm-modal").modal("hide");
        onConfirm();
      });
    $("#confirm-modal").modal("show");
  },

  setBusy: function (button, busy) {
    let $button = $(button);
    if (busy) {
      $button.data("label", $button.html()).prop("disabled", true).html('<span class="spinner-border spinner-border-sm"></span>');
    } else {
      $button.prop("disabled", false).html($button.data("label") || $button.html());
    }
  },

  emptyRow: function (colspan, message) {
    return '<tr><td colspan="' + colspan + '" class="text-center text-muted py-4">' + Utils.escape(message) + "</td></tr>";
  }
};
