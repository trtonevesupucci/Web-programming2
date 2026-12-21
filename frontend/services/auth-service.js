let AuthService = {
  getToken: function () {
    return localStorage.getItem("user_token");
  },

  getPayload: function () {
    return Utils.parseJwt(AuthService.getToken());
  },

  isLoggedIn: function () {
    let payload = AuthService.getPayload();
    return !!(payload && payload.user && (!payload.exp || payload.exp * 1000 > Date.now()));
  },

  getUser: function () {
    let payload = AuthService.getPayload();
    if (!payload || !payload.user) return null;
    let stored = JSON.parse(localStorage.getItem("user") || "{}");
    return Object.assign({}, payload.user, stored, { id: payload.user.id, role: payload.user.role });
  },

  getRole: function () {
    let user = AuthService.getUser();
    return user ? user.role : null;
  },

  isAdmin: function () {
    return AuthService.isLoggedIn() && AuthService.getRole() === Constants.ADMIN_ROLE;
  },

  saveUser: function (user) {
    localStorage.setItem("user", JSON.stringify({ name: user.name, email: user.email, phone: user.phone }));
  },

  clearSession: function () {
    localStorage.removeItem("user_token");
    localStorage.removeItem("user");
    CartService.clear();
  },

  initLogin: function () {
    let $form = $("#login-form");
    if (!$form.length) return;
    $form.validate({
      rules: {
        email: { required: true, email: true },
        password: { required: true }
      },
      submitHandler: function (form) {
        AuthService.login(Utils.formToObject(form), $(form).find("button[type=submit]"));
      }
    });
  },

  login: function (credentials, button) {
    Utils.setBusy(button, true);
    RestClient.post(
      "auth/login",
      { email: credentials.email, password: credentials.password },
      function (response) {
        Utils.setBusy(button, false);
        localStorage.setItem("user_token", response.data.token);
        AuthService.saveUser(response.data);
        $("#login-form").trigger("reset");
        App.renderNav();
        toastr.success("Welcome, " + response.data.name + "!");
        location.hash = App.homeView();
      },
      function (xhr) {
        Utils.setBusy(button, false);
        Utils.showError(xhr, "Login failed");
      }
    );
  },

  initRegister: function () {
    let $form = $("#register-form");
    if (!$form.length) return;
    $form.validate({
      rules: {
        name: { required: true, minlength: 2, maxlength: 100 },
        email: { required: true, email: true, maxlength: 100 },
        phone: { maxlength: 20 },
        password: { required: true, minlength: 6 },
        confirm_password: { required: true, equalTo: "#register-password" }
      },
      messages: {
        confirm_password: { equalTo: "Passwords do not match" }
      },
      submitHandler: function (form) {
        AuthService.register(Utils.formToObject(form), $(form).find("button[type=submit]"));
      }
    });
  },

  register: function (data, button) {
    Utils.setBusy(button, true);
    RestClient.post(
      "auth/register",
      { name: data.name, email: data.email, phone: data.phone || null, password: data.password },
      function () {
        Utils.setBusy(button, false);
        $("#register-form").trigger("reset");
        toastr.success("Your account has been created.");
        AuthService.login({ email: data.email, password: data.password }, button);
      },
      function (xhr) {
        Utils.setBusy(button, false);
        Utils.showError(xhr, "Registration failed");
      }
    );
  },

  logout: function () {
    AuthService.clearSession();
    App.renderNav();
    toastr.info("You have been logged out.");
    location.hash = "login";
  }
};
