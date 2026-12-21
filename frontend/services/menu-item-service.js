let MenuItemService = {
  items: [],
  activeCategory: "all",

  getAll: function (callback, error_callback) {
    RestClient.get("menu-items", callback, error_callback);
  },

  getAvailable: function (callback, error_callback) {
    RestClient.get("menu-items/available", callback, error_callback);
  },

  getById: function (id, callback) {
    RestClient.get("menu-items/" + id, callback);
  },

  create: function (data, callback, error_callback) {
    RestClient.post("menu-items", data, callback, error_callback);
  },

  update: function (id, data, callback, error_callback) {
    RestClient.put("menu-items/" + id, data, callback, error_callback);
  },

  setAvailability: function (id, isAvailable, callback, error_callback) {
    RestClient.patch("menu-items/" + id + "/availability", { is_available: isAvailable }, callback, error_callback);
  },

  remove: function (id, callback, error_callback) {
    RestClient.delete("menu-items/" + id, null, callback, error_callback);
  },

  imageHtml: function (item) {
    if (item.image_url) {
      return '<img src="' + Utils.escape(item.image_url) + '" class="card-img-top dish-image" alt="' + Utils.escape(item.name) + '">';
    }
    return '<div class="card-img-top dish-image">🍽️</div>';
  },

  bindMenuPage: function () {
    $("#menu-search").on("input", MenuItemService.renderMenu);
    $("#menu-categories").on("click", "button", function () {
      MenuItemService.activeCategory = String($(this).data("category"));
      $("#menu-categories button").removeClass("active");
      $(this).addClass("active");
      MenuItemService.renderMenu();
    });
  },

  initMenuPage: function () {
    CategoryService.getAll(function (categories) {
      let html = '<button class="btn btn-outline-primary btn-sm' + (MenuItemService.activeCategory === "all" ? " active" : "") + '" data-category="all">All</button>';
      categories.forEach(function (category) {
        html +=
          '<button class="btn btn-outline-primary btn-sm' + (MenuItemService.activeCategory === String(category.id) ? " active" : "") + '" data-category="' + category.id + '">' +
          Utils.escape(category.name) +
          "</button>";
      });
      $("#menu-categories").html(html);
    });

    MenuItemService.getAll(
      function (items) {
        MenuItemService.items = items;
        MenuItemService.renderMenu();
      },
      function (xhr) {
        $("#menu-items-container").html('<div class="col-12"><div class="alert alert-danger">The menu could not be loaded.</div></div>');
        Utils.showError(xhr, "Failed to load the menu");
      }
    );
  },

  renderMenu: function () {
    let term = ($("#menu-search").val() || "").toLowerCase().trim();
    let loggedIn = AuthService.isLoggedIn();
    let items = MenuItemService.items.filter(function (item) {
      let inCategory = MenuItemService.activeCategory === "all" || String(item.category_id) === MenuItemService.activeCategory;
      let matches = !term || item.name.toLowerCase().indexOf(term) !== -1 || (item.description || "").toLowerCase().indexOf(term) !== -1;
      return inCategory && matches;
    });

    if (items.length === 0) {
      $("#menu-items-container").html('<div class="col-12"><p class="text-muted text-center py-5">No dishes match your search.</p></div>');
      return;
    }

    let html = "";
    items.forEach(function (item) {
      let available = parseInt(item.is_available) === 1;
      let action;
      if (!available) {
        action = '<button class="btn btn-sm btn-secondary" disabled>Unavailable</button>';
      } else if (loggedIn) {
        action = '<button class="btn btn-sm btn-primary" onclick="MenuItemService.addToCart(' + item.id + ')">Add to cart</button>';
      } else {
        action = '<a class="btn btn-sm btn-outline-primary" href="#login">Log in to order</a>';
      }
      html +=
        '<div class="col-sm-6 col-lg-4">' +
        '<div class="card dish-card h-100 shadow-sm' + (available ? "" : " unavailable") + '">' +
        MenuItemService.imageHtml(item) +
        '<div class="card-body d-flex flex-column">' +
        '<div class="d-flex justify-content-between align-items-start gap-2">' +
        '<h5 class="card-title mb-1">' + Utils.escape(item.name) + "</h5>" +
        '<span class="badge text-bg-light">' + Utils.escape(item.category_name) + "</span>" +
        "</div>" +
        '<p class="card-text text-muted small flex-grow-1">' + Utils.escape(item.description) + "</p>" +
        '<div class="d-flex justify-content-between align-items-center">' +
        '<span class="price fs-5">' + Utils.money(item.price) + "</span>" +
        action +
        "</div></div></div></div>";
    });
    $("#menu-items-container").html(html);
  },

  addToCart: function (id) {
    let item = MenuItemService.items.find(function (row) {
      return row.id == id;
    });
    if (item) {
      CartService.add(item);
    }
  },

  initAdminPage: function () {
    let $form = $("#menu-item-form");
    if (!$form.length) return;
    $form.validate({
      rules: {
        name: { required: true, minlength: 2, maxlength: 150 },
        category_id: { required: true },
        price: { required: true, number: true, min: 0.01, max: 10000 },
        description: { maxlength: 1000 },
        image_url: { url: true, maxlength: 255 }
      },
      submitHandler: function (form) {
        MenuItemService.save(form, $(form).find("button[type=submit]"));
      }
    });
    MenuItemService.loadCategoryOptions();
    MenuItemService.loadTable();
  },

  loadCategoryOptions: function (selected) {
    CategoryService.getAll(function (categories) {
      let html = '<option value="">Select a category</option>';
      categories.forEach(function (category) {
        html += '<option value="' + category.id + '">' + Utils.escape(category.name) + "</option>";
      });
      $("#menu-item-category").html(html);
      if (selected) $("#menu-item-category").val(selected);
    });
  },

  loadTable: function () {
    MenuItemService.getAll(function (data) {
      MenuItemService.items = data;
      Utils.datatable(
        "menu-items-table",
        [
          { data: "id", title: "ID" },
          { data: "name", title: "Name", render: Utils.escape },
          { data: "category_name", title: "Category", render: Utils.escape },
          {
            data: "price",
            title: "Price",
            render: function (data, type) {
              return type === "display" ? Utils.money(data) : parseFloat(data);
            }
          },
          {
            data: "is_available",
            title: "Available",
            render: function (data, type, row) {
              if (type !== "display") return data;
              return (
                '<div class="form-check form-switch">' +
                '<input class="form-check-input" type="checkbox" role="switch"' + (parseInt(data) === 1 ? " checked" : "") +
                ' onchange="MenuItemService.toggleAvailability(' + row.id + ', this.checked)">' +
                "</div>"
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
                '<button class="btn btn-sm btn-outline-primary" onclick="MenuItemService.openModal(' + row.id + ')">Edit</button>' +
                '<button class="btn btn-sm btn-outline-danger" onclick="MenuItemService.confirmDelete(' + row.id + ')">Delete</button>' +
                "</div>"
              );
            }
          }
        ],
        data,
        10,
        [[0, "asc"]]
      );
    });
  },

  openModal: function (id) {
    let $form = $("#menu-item-form");
    $form.trigger("reset");
    $form.validate().resetForm();
    $form.find("[name=id]").val("");
    $("#menu-item-available").prop("checked", true);
    $("#menu-item-modal-title").text(id ? "Edit menu item" : "Add menu item");
    if (id) {
      MenuItemService.getById(id, function (item) {
        $form.find("[name=id]").val(item.id);
        $form.find("[name=name]").val(item.name);
        $form.find("[name=category_id]").val(item.category_id);
        $form.find("[name=price]").val(item.price);
        $form.find("[name=description]").val(item.description);
        $form.find("[name=image_url]").val(item.image_url);
        $("#menu-item-available").prop("checked", parseInt(item.is_available) === 1);
        $("#menu-item-modal").modal("show");
      });
    } else {
      $("#menu-item-modal").modal("show");
    }
  },

  save: function (form, button) {
    let data = Utils.formToObject(form);
    let payload = {
      name: data.name,
      category_id: data.category_id,
      price: data.price,
      description: data.description || null,
      image_url: data.image_url || null,
      is_available: $("#menu-item-available").is(":checked")
    };
    let done = function () {
      Utils.setBusy(button, false);
      $("#menu-item-modal").modal("hide");
      toastr.success(data.id ? "Menu item updated" : "Menu item added");
      MenuItemService.loadTable();
    };
    let fail = function (xhr) {
      Utils.setBusy(button, false);
      Utils.showError(xhr, "Failed to save menu item");
    };
    Utils.setBusy(button, true);
    if (data.id) {
      MenuItemService.update(data.id, payload, done, fail);
    } else {
      MenuItemService.create(payload, done, fail);
    }
  },

  toggleAvailability: function (id, isAvailable) {
    MenuItemService.setAvailability(
      id,
      isAvailable,
      function () {
        toastr.success(isAvailable ? "Item is now available" : "Item is now unavailable");
      },
      function (xhr) {
        Utils.showError(xhr, "Failed to change availability");
        MenuItemService.loadTable();
      }
    );
  },

  confirmDelete: function (id) {
    let item = MenuItemService.items.find(function (row) {
      return row.id == id;
    });
    Utils.confirm(
      "Delete <strong>" + Utils.escape(item ? item.name : "#" + id) + "</strong>? It will also be removed from existing orders.",
      function () {
        MenuItemService.remove(
          id,
          function () {
            toastr.success("Menu item deleted");
            MenuItemService.loadTable();
          },
          function (xhr) {
            Utils.showError(xhr, "Failed to delete menu item");
          }
        );
      },
      "Delete"
    );
  }
};
