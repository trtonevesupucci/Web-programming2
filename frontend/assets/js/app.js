let App = {
  access: {
    home: "all",
    menu: "all",
    login: "guest",
    register: "guest",
    cart: "user",
    orders: "user",
    reservations: "user",
    profile: "user",
    "admin-dashboard": "admin",
    "admin-users": "admin",
    "admin-categories": "admin",
    "admin-menu-items": "admin",
    "admin-orders": "admin",
    "admin-reservations": "admin"
  },

  homeView: function () {
    return AuthService.isAdmin() ? "admin-dashboard" : "home";
  },

  guard: function () {
    let view = location.hash.slice(1);
    let rule = App.access[view];

    if (!rule) {
      location.hash = App.homeView();
      return;
    }
    if (rule === "guest" && AuthService.isLoggedIn()) {
      location.hash = App.homeView();
      return;
    }
    if ((rule === "user" || rule === "admin") && !AuthService.isLoggedIn()) {
      toastr.info("Please log in to continue.");
      location.hash = "login";
      return;
    }
    if (rule === "admin" && !AuthService.isAdmin()) {
      toastr.error("You do not have permission to view this page.");
      location.hash = "home";
      return;
    }

    $("#spapp > section").removeClass("active-view");
    $("#" + view).addClass("active-view");
    $("#tabs .nav-link, #tabs .dropdown-item").removeClass("active");
    $('#tabs a[href="#' + view + '"]').addClass("active");
    $("#main-nav").collapse("hide");
    window.scrollTo(0, 0);
  },

  navLink: function (view, label) {
    return '<li class="nav-item"><a class="nav-link" href="#' + view + '">' + label + "</a></li>";
  },

  renderNav: function () {
    let nav = "";
    if (!AuthService.isLoggedIn()) {
      nav += App.navLink("home", "Home");
      nav += App.navLink("menu", "Menu");
      nav += App.navLink("login", "Login");
      nav += '<li class="nav-item ms-lg-2"><a class="btn btn-primary btn-sm" href="#register">Sign up</a></li>';
    } else {
      let user = AuthService.getUser();
      if (AuthService.isAdmin()) {
        nav += App.navLink("admin-dashboard", "Dashboard");
        nav +=
          '<li class="nav-item dropdown">' +
          '<a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">Manage</a>' +
          '<ul class="dropdown-menu dropdown-menu-dark">' +
          '<li><a class="dropdown-item" href="#admin-users">Users</a></li>' +
          '<li><a class="dropdown-item" href="#admin-categories">Categories</a></li>' +
          '<li><a class="dropdown-item" href="#admin-menu-items">Menu items</a></li>' +
          '<li><a class="dropdown-item" href="#admin-orders">Orders</a></li>' +
          '<li><a class="dropdown-item" href="#admin-reservations">Reservations</a></li>' +
          "</ul></li>";
        nav += App.navLink("menu", "Menu");
      } else {
        nav += App.navLink("home", "Home");
        nav += App.navLink("menu", "Menu");
        nav += App.navLink("orders", "My orders");
        nav += App.navLink("reservations", "Reservations");
      }
      nav += '<li class="nav-item"><a class="nav-link" href="#cart">Cart <span class="badge rounded-pill text-bg-warning" id="cart-count">0</span></a></li>';
      nav += App.navLink("profile", "👤 " + Utils.escape(user.name));
      nav += '<li class="nav-item ms-lg-2"><button class="btn btn-outline-light btn-sm" onclick="AuthService.logout()">Logout</button></li>';
    }
    $("#tabs").html(nav);
    CartService.updateBadge();
  },

  sessionExpired: function () {
    if (!localStorage.getItem("user_token")) return;
    AuthService.clearSession();
    App.renderNav();
    toastr.warning("Your session has expired. Please log in again.");
    location.hash = "login";
  },

  start: function () {
    toastr.options = { positionClass: "toast-bottom-right", timeOut: 3500, preventDuplicates: true };
    RestClient.onUnauthorized = App.sessionExpired;

    if (localStorage.getItem("user_token") && !AuthService.isLoggedIn()) {
      AuthService.clearSession();
    }
    App.renderNav();

    let app = $.spapp({ defaultView: App.homeView(), templateDir: "pages/", pageNotFound: "home" });

    app.route({ view: "home", onReady: DashboardService.initHome });
    app.route({ view: "menu", onCreate: MenuItemService.bindMenuPage, onReady: MenuItemService.initMenuPage });
    app.route({ view: "login", onReady: AuthService.initLogin });
    app.route({ view: "register", onReady: AuthService.initRegister });
    app.route({ view: "cart", onReady: CartService.initPage });
    app.route({ view: "orders", onReady: OrderService.initCustomerPage });
    app.route({ view: "reservations", onReady: ReservationService.initCustomerPage });
    app.route({ view: "profile", onReady: UserService.initProfile });
    app.route({ view: "admin-dashboard", onReady: DashboardService.initAdmin });
    app.route({ view: "admin-users", onReady: UserService.initAdminPage });
    app.route({ view: "admin-categories", onReady: CategoryService.initAdminPage });
    app.route({ view: "admin-menu-items", onReady: MenuItemService.initAdminPage });
    app.route({ view: "admin-orders", onReady: OrderService.initAdminPage });
    app.route({ view: "admin-reservations", onReady: ReservationService.initAdminPage });

    window.addEventListener("hashchange", App.guard);
    if (location.hash) {
      App.guard();
    }
    app.run();
  }
};

$(document).ready(App.start);
