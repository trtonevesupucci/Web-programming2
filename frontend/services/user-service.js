let UserService = {
  rows: [],

  getAll: function (callback, error_callback) {
    RestClient.get("users", callback, error_callback);
  },

  getCustomers: function (callback) {
    RestClient.get("users?role=" + Constants.CUSTOMER_ROLE, callback);
  },

  getById: function (id, callback) {
    RestClient.get("users/" + id, callback);
  },

  getMe: function (callback, error_callback) {
    RestClient.get("auth/me", callback, error_callback);
  },

  create: function (data, callback, error_callback) {
    RestClient.post("users", data, callback, error_callback);
  },

  update: function (id, data, callback, error_callback) {
    RestClient.put("users/" + id, data, callback, error_callback);
  },

  remove: function (id, callback, error_callback) {
    RestClient.delete("users/" + id, null, callback, error_callback);
  },

  initAdminPage: function () {
    let $form = $("#user-form");
    if (!$form.length) return;
    $form.validate({
      rules: {
        name: { required: true, minlength: 2, maxlength: 100 },
        email: { required: true, email: true, maxlength: 100 },
        phone: { maxlength: 20 },
        role: { required: true },
        password: {
          required: function () {
            return !$("#user-form [name=id]").val();
          },
          minlength: 6
        }
      },
      submitHandler: function (form) {
        UserService.save(Utils.formToObject(form), $(form).find("button[type=submit]"));
      }
    });
    UserService.loadTable();
  },

  loadTable: function () {
    let currentId = AuthService.getUser().id;
    UserService.getAll(function (users) {
      UserService.rows = users;
      Utils.datatable(
        "users-table",
        [
          { data: "id", title: "ID" },
          { data: "name", title: "Name", render: Utils.escape },
          { data: "email", title: "Email", render: Utils.escape },
          { data: "phone", title: "Phone", render: Utils.escape },
          {
            data: "role",
            title: "Role",
            render: function (data, type) {
              return type === "display" ? Utils.roleBadge(data) : data;
            }
          },
          { data: "created_at", title: "Joined", render: Utils.date },
          {
            data: null,
            title: "Actions",
            orderable: false,
            render: function (data, type, row) {
              return (
                '<div class="d-flex gap-2">' +
                '<button class="btn btn-sm btn-outline-primary" onclick="UserService.openModal(' + row.id + ')">Edit</button>' +
                (row.id == currentId ? "" : '<button class="btn btn-sm btn-outline-danger" onclick="UserService.confirmDelete(' + row.id + ')">Delete</button>') +
                "</div>"
              );
            }
          }
        ],
        users,
        10,
        [[0, "asc"]]
      );
    });
  },

  openModal: function (id) {
    let $form = $("#user-form");
    $form.trigger("reset");
    $form.validate().resetForm();
    $form.find("[name=id]").val("");
    $("#user-modal-title").text(id ? "Edit user" : "Add user");
    $("#user-password-hint").toggleClass("d-none", !id);
    if (id) {
      UserService.getById(id, function (user) {
        $form.find("[name=id]").val(user.id);
        $form.find("[name=name]").val(user.name);
        $form.find("[name=email]").val(user.email);
        $form.find("[name=phone]").val(user.phone);
        $form.find("[name=role]").val(user.role);
        $("#user-modal").modal("show");
      });
    } else {
      $form.find("[name=role]").val(Constants.CUSTOMER_ROLE);
      $("#user-modal").modal("show");
    }
  },

  save: function (data, button) {
    let payload = { name: data.name, email: data.email, phone: data.phone || null, role: data.role };
    if (data.password) payload.password = data.password;
    let done = function () {
      Utils.setBusy(button, false);
      $("#user-modal").modal("hide");
      toastr.success(data.id ? "User updated" : "User added");
      UserService.loadTable();
    };
    let fail = function (xhr) {
      Utils.setBusy(button, false);
      Utils.showError(xhr, "Failed to save user");
    };
    Utils.setBusy(button, true);
    if (data.id) {
      UserService.update(data.id, payload, done, fail);
    } else {
      UserService.create(payload, done, fail);
    }
  },

  confirmDelete: function (id) {
    let user = UserService.rows.find(function (row) {
      return row.id == id;
    });
    Utils.confirm(
      "Delete user <strong>" + Utils.escape(user ? user.name : "#" + id) + "</strong>? Their orders and reservations will also be deleted.",
      function () {
        UserService.remove(
          id,
          function () {
            toastr.success("User deleted");
            UserService.loadTable();
          },
          function (xhr) {
            Utils.showError(xhr, "Failed to delete user");
          }
        );
      },
      "Delete"
    );
  },

  initProfile: function () {
    let $form = $("#profile-form");
    if (!$form.length) return;
    $form.validate({
      rules: {
        name: { required: true, minlength: 2, maxlength: 100 },
        email: { required: true, email: true, maxlength: 100 },
        phone: { maxlength: 20 },
        password: { minlength: 6 },
        confirm_password: { equalTo: "#profile-password" }
      },
      messages: {
        confirm_password: { equalTo: "Passwords do not match" }
      },
      submitHandler: function (form) {
        UserService.saveProfile(Utils.formToObject(form), $(form).find("button[type=submit]"));
      }
    });
    UserService.loadProfile();
  },

  loadProfile: function () {
    UserService.getMe(function (user) {
      $("#profile-name").text(user.name);
      $("#profile-email").text(user.email);
      $("#profile-phone").text(user.phone || "Not set");
      $("#profile-role").html(Utils.roleBadge(user.role));
      $("#profile-joined").text(Utils.date(user.created_at));
      let $form = $("#profile-form");
      $form.trigger("reset");
      $form.find("[name=name]").val(user.name);
      $form.find("[name=email]").val(user.email);
      $form.find("[name=phone]").val(user.phone);
    });

    let userId = AuthService.getUser().id;
    OrderService.listByUser(userId, function (orders) {
      let spent = orders
        .filter(function (order) {
          return order.status !== "cancelled";
        })
        .reduce(function (sum, order) {
          return sum + parseFloat(order.total_amount);
        }, 0);
      $("#profile-orders").text(orders.length);
      $("#profile-spent").text(Utils.money(spent));
    });

    ReservationService.listByUser(userId, function (reservations) {
      $("#profile-reservations").text(reservations.length);
    });
  },

  saveProfile: function (data, button) {
    let user = AuthService.getUser();
    let payload = { name: data.name, email: data.email, phone: data.phone || null };
    if (data.password) payload.password = data.password;
    Utils.setBusy(button, true);
    UserService.update(
      user.id,
      payload,
      function (updated) {
        Utils.setBusy(button, false);
        AuthService.saveUser(updated);
        App.renderNav();
        toastr.success("Your profile has been updated");
        UserService.loadProfile();
      },
      function (xhr) {
        Utils.setBusy(button, false);
        Utils.showError(xhr, "Failed to update your profile");
      }
    );
  }
};
