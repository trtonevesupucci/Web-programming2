let DashboardService = {
  initHome: function () {
    if (!$("#home-featured").length) return;
    let loggedIn = AuthService.isLoggedIn();
    $("#home-guest").toggleClass("d-none", loggedIn);
    $("#home-user").toggleClass("d-none", !loggedIn);

    if (loggedIn) {
      DashboardService.loadCustomerSummary();
    }
    DashboardService.loadFeatured();
    RecipeService.initWidget();
  },

  loadCustomerSummary: function () {
    let user = AuthService.getUser();
    $("#home-user-name").text(user.name);
    $("#home-admin-link").toggleClass("d-none", !AuthService.isAdmin());

    OrderService.listByUser(user.id, function (orders) {
      let active = orders.filter(function (order) {
        return Constants.FINAL_ORDER_STATUSES.indexOf(order.status) === -1;
      });
      $("#home-orders-total").text(orders.length);
      $("#home-orders-active").text(active.length);
      if (orders.length) {
        let latest = orders[0];
        $("#home-latest-order").html(
          "Your latest order <strong>#" + latest.id + "</strong> (" + Utils.money(latest.total_amount) + ") is " + Utils.statusBadge(latest.status) +
            ' <a href="#" onclick="OrderService.openDetails(' + latest.id + '); return false;">View</a>'
        );
      } else {
        $("#home-latest-order").html('You have not ordered yet. <a href="#menu">Browse the menu</a> to place your first order.');
      }
    });

    ReservationService.listByUser(user.id, function (reservations) {
      let today = Utils.today();
      let upcoming = reservations
        .filter(function (reservation) {
          return reservation.reservation_date >= today && !ReservationService.isFinal(reservation.status);
        })
        .sort(function (a, b) {
          return (a.reservation_date + a.reservation_time).localeCompare(b.reservation_date + b.reservation_time);
        });
      $("#home-reservations-upcoming").text(upcoming.length);
      if (upcoming.length) {
        let next = upcoming[0];
        $("#home-next-reservation").html(
          "Next table: <strong>" + Utils.escape(next.reservation_date) + " at " + Utils.escape(Utils.time(next.reservation_time)) + "</strong> for " + next.guests + " " + Utils.statusBadge(next.status)
        );
      } else {
        $("#home-next-reservation").html('No upcoming reservations. <a href="#reservations">Book a table</a>.');
      }
    });
  },

  loadFeatured: function () {
    MenuItemService.getAvailable(function (items) {
      if (items.length === 0) {
        $("#home-featured").html('<p class="text-muted">The menu is being updated. Please check back soon.</p>');
        return;
      }
      let html = "";
      items.slice(0, 3).forEach(function (item) {
        html +=
          '<div class="col-md-4">' +
          '<div class="card dish-card h-100 shadow-sm">' +
          MenuItemService.imageHtml(item) +
          '<div class="card-body">' +
          '<h5 class="card-title">' + Utils.escape(item.name) + "</h5>" +
          '<p class="card-text text-muted small">' + Utils.escape(item.description) + "</p>" +
          '<span class="price">' + Utils.money(item.price) + "</span>" +
          "</div></div></div>";
      });
      $("#home-featured").html(html);
    });
  },

  initAdmin: function () {
    if (!$("#admin-stat-orders").length) return;
    OrderService.onChange = DashboardService.initAdmin;
    $("#admin-dashboard-name").text(AuthService.getUser().name);

    OrderService.list(null, function (orders) {
      let revenue = orders
        .filter(function (order) {
          return order.status === "delivered";
        })
        .reduce(function (sum, order) {
          return sum + parseFloat(order.total_amount);
        }, 0);
      let pending = orders.filter(function (order) {
        return order.status === "pending";
      });
      $("#admin-stat-orders").text(orders.length);
      $("#admin-stat-pending").text(pending.length);
      $("#admin-stat-revenue").text(Utils.money(revenue));

      let rows = orders.slice(0, 5).map(function (order) {
        return (
          "<tr>" +
          '<td><a href="#" onclick="OrderService.openDetails(' + order.id + '); return false;">#' + order.id + "</a></td>" +
          "<td>" + Utils.escape(order.user_name) + "</td>" +
          "<td>" + Utils.money(order.total_amount) + "</td>" +
          "<td>" + Utils.statusBadge(order.status) + "</td>" +
          "</tr>"
        );
      });
      $("#admin-latest-orders").html(rows.length ? rows.join("") : Utils.emptyRow(4, "No orders yet."));
    });

    UserService.getAll(function (users) {
      $("#admin-stat-users").text(users.length);
    });

    ReservationService.list(null, function (reservations) {
      let today = Utils.today();
      let upcoming = reservations
        .filter(function (reservation) {
          return reservation.reservation_date >= today && !ReservationService.isFinal(reservation.status);
        })
        .sort(function (a, b) {
          return (a.reservation_date + a.reservation_time).localeCompare(b.reservation_date + b.reservation_time);
        });
      $("#admin-stat-reservations").text(upcoming.length);
      let rows = upcoming.slice(0, 5).map(function (reservation) {
        return (
          "<tr>" +
          "<td>" + Utils.escape(reservation.reservation_date) + " " + Utils.escape(Utils.time(reservation.reservation_time)) + "</td>" +
          "<td>" + Utils.escape(reservation.user_name) + "</td>" +
          "<td>" + reservation.guests + "</td>" +
          "<td>" + Utils.statusBadge(reservation.status) + "</td>" +
          "</tr>"
        );
      });
      $("#admin-upcoming-reservations").html(rows.length ? rows.join("") : Utils.emptyRow(4, "No upcoming reservations."));
    });

    OrderItemService.getMostOrdered(5, function (items) {
      let rows = items.map(function (item, index) {
        return "<tr><td>" + (index + 1) + "</td><td>" + Utils.escape(item.name) + "</td><td>" + item.total_ordered + "</td></tr>";
      });
      $("#admin-most-ordered").html(rows.length ? rows.join("") : Utils.emptyRow(3, "No orders yet."));
    });
  }
};
