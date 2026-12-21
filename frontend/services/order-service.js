let OrderService = {
  onChange: null,
  current: null,

  list: function (status, callback, error_callback) {
    RestClient.get("orders" + (status ? "?status=" + encodeURIComponent(status) : ""), callback, error_callback);
  },

  listByUser: function (userId, callback, error_callback) {
    RestClient.get("orders/user/" + userId, callback, error_callback);
  },

  get: function (id, callback, error_callback) {
    RestClient.get("orders/" + id, callback, error_callback);
  },

  create: function (data, callback, error_callback) {
    RestClient.post("orders", data, callback, error_callback);
  },

  update: function (id, data, callback, error_callback) {
    RestClient.put("orders/" + id, data, callback, error_callback);
  },

  updateStatus: function (id, status, callback, error_callback) {
    RestClient.patch("orders/" + id + "/status", { status: status }, callback, error_callback);
  },

  cancel: function (id, callback, error_callback) {
    RestClient.patch("orders/" + id + "/cancel", {}, callback, error_callback);
  },

  remove: function (id, callback, error_callback) {
    RestClient.delete("orders/" + id, null, callback, error_callback);
  },

  changed: function () {
    if (OrderService.onChange) OrderService.onChange();
  },

  initCustomerPage: function () {
    if (!$("#my-orders").length) return;
    OrderService.onChange = OrderService.loadCustomerOrders;
    OrderService.loadCustomerOrders();
  },

  loadCustomerOrders: function () {
    OrderService.list(null, function (orders) {
      if (orders.length === 0) {
        $("#my-orders").html(Utils.emptyRow(6, "You have no orders yet. Visit the menu to place one."));
        return;
      }
      let html = "";
      orders.forEach(function (order) {
        html +=
          "<tr>" +
          "<td>#" + order.id + "</td>" +
          "<td>" + Utils.escape(Utils.dateTime(order.order_date)) + "</td>" +
          "<td>" + order.item_count + "</td>" +
          "<td>" + Utils.money(order.total_amount) + "</td>" +
          "<td>" + Utils.statusBadge(order.status) + "</td>" +
          '<td class="text-end text-nowrap">' +
          '<button class="btn btn-sm btn-outline-primary" onclick="OrderService.openDetails(' + order.id + ')">Details</button> ' +
          (order.status === "pending" ? '<button class="btn btn-sm btn-outline-danger" onclick="OrderService.confirmCancel(' + order.id + ')">Cancel</button>' : "") +
          "</td></tr>";
      });
      $("#my-orders").html(html);
    });
  },

  initAdminPage: function () {
    if (!$("#admin-orders-table").length) return;
    OrderService.onChange = OrderService.loadAdminOrders;
    $("#orders-status-filter").off("change").on("change", OrderService.loadAdminOrders);
    OrderService.loadAdminOrders();
  },

  loadAdminOrders: function () {
    OrderService.list($("#orders-status-filter").val(), function (orders) {
      Utils.datatable("admin-orders-table", [
        { data: "id", title: "ID" },
        {
          data: "user_name",
          title: "Customer",
          render: function (data, type, row) {
            return Utils.escape(data) + '<div class="small text-muted">' + Utils.escape(row.user_email) + "</div>";
          }
        },
        { data: "order_date", title: "Date", render: Utils.dateTime },
        { data: "item_count", title: "Items" },
        {
          data: "total_amount",
          title: "Total",
          render: function (data, type) {
            return type === "display" ? Utils.money(data) : parseFloat(data);
          }
        },
        {
          data: "status",
          title: "Status",
          render: function (data, type, row) {
            if (type !== "display") return data;
            let final = Constants.FINAL_ORDER_STATUSES.indexOf(data) !== -1;
            return (
              '<select class="form-select form-select-sm status-select"' + (final ? " disabled" : "") +
              ' onchange="OrderService.changeStatus(' + row.id + ', this.value)">' +
              Utils.statusOptions(Constants.ORDER_STATUSES, data) +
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
              '<button class="btn btn-sm btn-outline-primary" onclick="OrderService.openDetails(' + row.id + ')">Details</button>' +
              '<button class="btn btn-sm btn-outline-danger" onclick="OrderService.confirmDelete(' + row.id + ')">Delete</button>' +
              "</div>"
            );
          }
        }
      ], orders);
    });
  },

  openDetails: function (id) {
    OrderService.get(id, function (order) {
      OrderService.current = order;
      OrderService.renderDetails(order);
      $("#order-modal").modal("show");
      if (order.status === "pending") {
        MenuItemService.getAvailable(function (items) {
          let html = '<option value="">Add a dish...</option>';
          items.forEach(function (item) {
            html += '<option value="' + item.id + '">' + Utils.escape(item.name) + " - " + Utils.money(item.price) + "</option>";
          });
          $("#order-add-item").html(html);
        });
      }
    });
  },

  renderDetails: function (order) {
    let isAdmin = AuthService.isAdmin();
    let editable = order.status === "pending";
    let canRemove = editable && order.items.length > 1;

    let rows = "";
    order.items.forEach(function (item) {
      rows +=
        "<tr>" +
        "<td>" + Utils.escape(item.item_name) + "</td>" +
        "<td>" + Utils.money(item.price) + "</td>" +
        "<td>" +
        (editable
          ? '<input type="number" min="1" max="50" class="form-control form-control-sm qty-input" value="' + item.quantity + '" onchange="OrderItemService.changeQuantity(' + item.id + ', this.value, ' + order.id + ')">'
          : item.quantity) +
        "</td>" +
        "<td>" + Utils.money(item.price * item.quantity) + "</td>" +
        '<td class="text-end">' +
        (canRemove ? '<button class="btn btn-sm btn-outline-danger" onclick="OrderItemService.removeItem(' + item.id + ", " + order.id + ')">Remove</button>' : "") +
        "</td></tr>";
    });

    let body =
      '<div class="row g-3 mb-3">' +
      '<div class="col-sm-6"><div class="text-muted small">Date</div>' + Utils.escape(Utils.dateTime(order.order_date)) + "</div>" +
      '<div class="col-sm-6"><div class="text-muted small">Status</div>' + Utils.statusBadge(order.status) + "</div>" +
      (isAdmin
        ? '<div class="col-sm-6"><div class="text-muted small">Customer</div>' + Utils.escape(order.user_name) + "</div>" +
          '<div class="col-sm-6"><div class="text-muted small">Contact</div>' + Utils.escape(order.user_email) + (order.user_phone ? ", " + Utils.escape(order.user_phone) : "") + "</div>"
        : "") +
      "</div>" +
      '<div class="table-responsive"><table class="table align-middle">' +
      "<thead><tr><th>Dish</th><th>Price</th><th>Qty</th><th>Subtotal</th><th></th></tr></thead>" +
      "<tbody>" + rows + "</tbody>" +
      '<tfoot><tr><th colspan="3" class="text-end">Total</th><th class="price">' + Utils.money(order.total_amount) + "</th><th></th></tr></tfoot>" +
      "</table></div>";

    if (editable) {
      body +=
        '<div class="d-flex flex-wrap gap-2 mb-3">' +
        '<select class="form-select form-select-sm" id="order-add-item" style="max-width: 320px;"><option value="">Loading dishes...</option></select>' +
        '<input type="number" min="1" max="50" value="1" class="form-control form-control-sm qty-input" id="order-add-quantity">' +
        '<button class="btn btn-sm btn-primary" onclick="OrderItemService.addItem(' + order.id + ')">Add item</button>' +
        "</div>";
    }

    if (isAdmin) {
      body +=
        '<label class="form-label" for="order-instructions">Special instructions</label>' +
        '<div class="d-flex gap-2">' +
        '<textarea class="form-control" id="order-instructions" rows="2" maxlength="500">' + Utils.escape(order.special_instructions) + "</textarea>" +
        '<button class="btn btn-outline-primary align-self-start" onclick="OrderService.saveInstructions(' + order.id + ')">Save</button>' +
        "</div>";
    } else {
      body += '<div class="text-muted small">Special instructions</div><p>' + (Utils.escape(order.special_instructions) || "None") + "</p>";
    }

    let footer = "";
    if (isAdmin) {
      let final = Constants.FINAL_ORDER_STATUSES.indexOf(order.status) !== -1;
      footer +=
        '<select class="form-select form-select-sm status-select me-auto" style="max-width: 180px;"' + (final ? " disabled" : "") +
        ' onchange="OrderService.changeStatus(' + order.id + ', this.value, true)">' +
        Utils.statusOptions(Constants.ORDER_STATUSES, order.status) +
        "</select>" +
        '<button class="btn btn-outline-danger" onclick="OrderService.confirmDelete(' + order.id + ')">Delete order</button>';
    } else if (editable) {
      footer += '<button class="btn btn-outline-danger me-auto" onclick="OrderService.confirmCancel(' + order.id + ')">Cancel order</button>';
    }
    footer += '<button class="btn btn-secondary" data-bs-dismiss="modal">Close</button>';

    $("#order-modal-title").text("Order #" + order.id);
    $("#order-modal-body").html(body);
    $("#order-modal-footer").html(footer);
  },

  refreshDetails: function (id) {
    if ($("#order-modal").hasClass("show") && OrderService.current && OrderService.current.id == id) {
      OrderService.openDetails(id);
    }
  },

  changeStatus: function (id, status, fromModal) {
    OrderService.updateStatus(
      id,
      status,
      function () {
        toastr.success("Order #" + id + " is now " + status);
        OrderService.changed();
        if (fromModal) OrderService.refreshDetails(id);
      },
      function (xhr) {
        Utils.showError(xhr, "Failed to change the status");
        OrderService.changed();
      }
    );
  },

  saveInstructions: function (id) {
    OrderService.update(
      id,
      { special_instructions: $("#order-instructions").val().trim() || null },
      function () {
        toastr.success("Instructions saved");
      },
      function (xhr) {
        Utils.showError(xhr, "Failed to save instructions");
      }
    );
  },

  confirmCancel: function (id) {
    Utils.confirm(
      "Cancel order <strong>#" + id + "</strong>? This cannot be undone.",
      function () {
        OrderService.cancel(
          id,
          function () {
            toastr.success("Order #" + id + " has been cancelled");
            OrderService.changed();
            OrderService.refreshDetails(id);
          },
          function (xhr) {
            Utils.showError(xhr, "Failed to cancel the order");
          }
        );
      },
      "Cancel order"
    );
  },

  confirmDelete: function (id) {
    Utils.confirm(
      "Delete order <strong>#" + id + "</strong> and all of its items?",
      function () {
        OrderService.remove(
          id,
          function () {
            toastr.success("Order deleted");
            $("#order-modal").modal("hide");
            OrderService.changed();
          },
          function (xhr) {
            Utils.showError(xhr, "Failed to delete the order");
          }
        );
      },
      "Delete"
    );
  }
};
