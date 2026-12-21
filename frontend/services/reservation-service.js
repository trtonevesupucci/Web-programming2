let ReservationService = {
  onChange: null,

  list: function (filters, callback, error_callback) {
    let params = $.param(filters || {});
    RestClient.get("reservations" + (params ? "?" + params : ""), callback, error_callback);
  },

  listByUser: function (userId, callback, error_callback) {
    RestClient.get("reservations/user/" + userId, callback, error_callback);
  },

  get: function (id, callback) {
    RestClient.get("reservations/" + id, callback);
  },

  create: function (data, callback, error_callback) {
    RestClient.post("reservations", data, callback, error_callback);
  },

  update: function (id, data, callback, error_callback) {
    RestClient.put("reservations/" + id, data, callback, error_callback);
  },

  updateStatus: function (id, status, callback, error_callback) {
    RestClient.patch("reservations/" + id + "/status", { status: status }, callback, error_callback);
  },

  cancel: function (id, callback, error_callback) {
    RestClient.patch("reservations/" + id + "/cancel", {}, callback, error_callback);
  },

  remove: function (id, callback, error_callback) {
    RestClient.delete("reservations/" + id, null, callback, error_callback);
  },

  changed: function () {
    if (ReservationService.onChange) ReservationService.onChange();
  },

  isFinal: function (status) {
    return Constants.FINAL_RESERVATION_STATUSES.indexOf(status) !== -1;
  },

  validationRules: {
    reservation_date: { required: true },
    reservation_time: { required: true },
    guests: { required: true, digits: true, min: 1, max: 20 },
    special_requests: { maxlength: 500 }
  },

  initModal: function () {
    let $form = $("#reservation-modal-form");
    if ($form.data("ready")) return;
    $form.data("ready", true);
    $("#reservation-modal-time").html(Utils.timeOptions());
    $form.validate({
      rules: ReservationService.validationRules,
      submitHandler: function (form) {
        ReservationService.saveModal(Utils.formToObject(form), $(form).find("button[type=submit]"));
      }
    });
  },

  initCustomerPage: function () {
    let $form = $("#reservation-form");
    if (!$form.length) return;
    ReservationService.initModal();
    ReservationService.onChange = ReservationService.loadCustomerReservations;
    $("#reservation-date").attr("min", Utils.today());
    $("#reservation-time").html(Utils.timeOptions("19:00"));
    $form.validate({
      rules: ReservationService.validationRules,
      submitHandler: function (form) {
        ReservationService.book(form, $(form).find("button[type=submit]"));
      }
    });
    ReservationService.loadCustomerReservations();
  },

  book: function (form, button) {
    let data = Utils.formToObject(form);
    Utils.setBusy(button, true);
    ReservationService.create(
      {
        reservation_date: data.reservation_date,
        reservation_time: data.reservation_time,
        guests: data.guests,
        special_requests: data.special_requests || null
      },
      function () {
        Utils.setBusy(button, false);
        form.reset();
        $("#reservation-time").val("19:00");
        toastr.success("Your table has been requested. We will confirm it soon.");
        ReservationService.changed();
      },
      function (xhr) {
        Utils.setBusy(button, false);
        Utils.showError(xhr, "Failed to create the reservation");
      }
    );
  },

  loadCustomerReservations: function () {
    ReservationService.list(null, function (reservations) {
      if (reservations.length === 0) {
        $("#my-reservations").html(Utils.emptyRow(5, "You have no reservations yet."));
        return;
      }
      let html = "";
      reservations.forEach(function (reservation) {
        let actions = "";
        if (!ReservationService.isFinal(reservation.status)) {
          if (reservation.reservation_date >= Utils.today()) {
            actions = '<button class="btn btn-sm btn-outline-primary" onclick="ReservationService.openModal(' + reservation.id + ')">Edit</button> ';
          }
          actions += '<button class="btn btn-sm btn-outline-danger" onclick="ReservationService.confirmCancel(' + reservation.id + ')">Cancel</button>';
        }
        html +=
          "<tr>" +
          "<td>" + Utils.escape(reservation.reservation_date) + "</td>" +
          "<td>" + Utils.escape(Utils.time(reservation.reservation_time)) + "</td>" +
          "<td>" + reservation.guests + "</td>" +
          "<td>" + Utils.statusBadge(reservation.status) + "</td>" +
          '<td class="text-end text-nowrap">' + actions + "</td>" +
          "</tr>";
      });
      $("#my-reservations").html(html);
    });
  },

  initAdminPage: function () {
    if (!$("#admin-reservations-table").length) return;
    ReservationService.initModal();
    ReservationService.onChange = ReservationService.loadAdminReservations;
    $("#reservations-status-filter, #reservations-date-filter").off("change").on("change", ReservationService.loadAdminReservations);
    ReservationService.loadAdminReservations();
  },

  clearFilters: function () {
    $("#reservations-status-filter").val("");
    $("#reservations-date-filter").val("");
    ReservationService.loadAdminReservations();
  },

  loadAdminReservations: function () {
    let filters = {};
    if ($("#reservations-status-filter").val()) filters.status = $("#reservations-status-filter").val();
    if ($("#reservations-date-filter").val()) filters.date = $("#reservations-date-filter").val();
    ReservationService.list(filters, function (reservations) {
      Utils.datatable("admin-reservations-table", [
        { data: "id", title: "ID" },
        {
          data: "user_name",
          title: "Customer",
          render: function (data, type, row) {
            return Utils.escape(data) + '<div class="small text-muted">' + Utils.escape(row.user_email) + "</div>";
          }
        },
        { data: "reservation_date", title: "Date" },
        { data: "reservation_time", title: "Time", render: Utils.time },
        { data: "guests", title: "Guests" },
        { data: "special_requests", title: "Requests", render: Utils.escape },
        {
          data: "status",
          title: "Status",
          render: function (data, type, row) {
            if (type !== "display") return data;
            return (
              '<select class="form-select form-select-sm status-select"' + (ReservationService.isFinal(data) ? " disabled" : "") +
              ' onchange="ReservationService.changeStatus(' + row.id + ', this.value)">' +
              Utils.statusOptions(Constants.RESERVATION_STATUSES, data) +
              "</select>"
            );
          }
        },
        {
          data: null,
          title: "Actions",
          orderable: false,
          render: function (data, type, row) {
            return (
              '<div class="d-flex gap-2">' +
              (ReservationService.isFinal(row.status) || row.reservation_date < Utils.today() ? "" : '<button class="btn btn-sm btn-outline-primary" onclick="ReservationService.openModal(' + row.id + ')">Edit</button>') +
              '<button class="btn btn-sm btn-outline-danger" onclick="ReservationService.confirmDelete(' + row.id + ')">Delete</button>' +
              "</div>"
            );
          }
        }
      ], reservations, 10, [[2, "desc"]]);
    });
  },

  openModal: function (id) {
    let isAdmin = AuthService.isAdmin();
    let $form = $("#reservation-modal-form");
    ReservationService.initModal();
    $form.trigger("reset");
    $form.validate().resetForm();
    $form.find("[name=id]").val(id || "");
    $("#reservation-modal-date").attr("min", Utils.today());
    $("#reservation-modal-user-group").toggleClass("d-none", !isAdmin || !!id);
    $("#reservation-modal-status-group").toggleClass("d-none", !isAdmin || !id);
    $("#reservation-modal-title").text(id ? "Edit reservation #" + id : "New reservation");

    if (!id) {
      $("#reservation-modal-time").val("19:00");
      $("#reservation-modal-guests").val(2);
      UserService.getCustomers(function (users) {
        let html = '<option value="">Select a customer</option>';
        users.forEach(function (user) {
          html += '<option value="' + user.id + '">' + Utils.escape(user.name) + " (" + Utils.escape(user.email) + ")</option>";
        });
        $("#reservation-modal-user").html(html);
        $("#reservation-modal").modal("show");
      });
      return;
    }

    ReservationService.get(id, function (reservation) {
      $("#reservation-modal-date").val(reservation.reservation_date);
      $("#reservation-modal-time").val(Utils.time(reservation.reservation_time));
      $("#reservation-modal-guests").val(reservation.guests);
      $("#reservation-modal-status").val(reservation.status);
      $("#reservation-modal-requests").val(reservation.special_requests);
      $("#reservation-modal").modal("show");
    });
  },

  saveModal: function (data, button) {
    let payload = {
      reservation_date: data.reservation_date,
      reservation_time: data.reservation_time,
      guests: data.guests,
      special_requests: data.special_requests || null
    };
    let done = function () {
      Utils.setBusy(button, false);
      $("#reservation-modal").modal("hide");
      toastr.success(data.id ? "Reservation updated" : "Reservation created");
      ReservationService.changed();
    };
    let fail = function (xhr) {
      Utils.setBusy(button, false);
      Utils.showError(xhr, "Failed to save the reservation");
    };

    if (data.id) {
      if (AuthService.isAdmin()) payload.status = data.status;
      Utils.setBusy(button, true);
      ReservationService.update(data.id, payload, done, fail);
      return;
    }
    if (!data.user_id) {
      toastr.warning("Please select a customer.");
      return;
    }
    payload.user_id = data.user_id;
    Utils.setBusy(button, true);
    ReservationService.create(payload, done, fail);
  },

  changeStatus: function (id, status) {
    ReservationService.updateStatus(
      id,
      status,
      function () {
        toastr.success("Reservation #" + id + " is now " + status);
        ReservationService.changed();
      },
      function (xhr) {
        Utils.showError(xhr, "Failed to change the status");
        ReservationService.changed();
      }
    );
  },

  confirmCancel: function (id) {
    Utils.confirm(
      "Cancel this reservation?",
      function () {
        ReservationService.cancel(
          id,
          function () {
            toastr.success("Reservation cancelled");
            ReservationService.changed();
          },
          function (xhr) {
            Utils.showError(xhr, "Failed to cancel the reservation");
          }
        );
      },
      "Cancel reservation"
    );
  },

  confirmDelete: function (id) {
    Utils.confirm(
      "Delete reservation <strong>#" + id + "</strong>?",
      function () {
        ReservationService.remove(
          id,
          function () {
            toastr.success("Reservation deleted");
            ReservationService.changed();
          },
          function (xhr) {
            Utils.showError(xhr, "Failed to delete the reservation");
          }
        );
      },
      "Delete"
    );
  }
};
