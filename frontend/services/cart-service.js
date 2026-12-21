let CartService = {
  MAX_QUANTITY: 50,

  getItems: function () {
    return JSON.parse(localStorage.getItem("cart") || "[]");
  },

  saveItems: function (items) {
    localStorage.setItem("cart", JSON.stringify(items));
    CartService.updateBadge();
  },

  add: function (menuItem) {
    let items = CartService.getItems();
    let existing = items.find(function (item) {
      return item.menu_item_id == menuItem.id;
    });
    if (existing) {
      if (existing.quantity >= CartService.MAX_QUANTITY) {
        toastr.warning("You can order at most " + CartService.MAX_QUANTITY + " of the same dish.");
        return;
      }
      existing.quantity++;
    } else {
      items.push({ menu_item_id: menuItem.id, name: menuItem.name, price: parseFloat(menuItem.price), quantity: 1 });
    }
    CartService.saveItems(items);
    toastr.success(menuItem.name + " added to your cart");
  },

  setQuantity: function (menuItemId, quantity) {
    quantity = parseInt(quantity);
    let items = CartService.getItems();
    let item = items.find(function (row) {
      return row.menu_item_id == menuItemId;
    });
    if (!item) return;
    if (isNaN(quantity) || quantity < 1) {
      CartService.remove(menuItemId);
      return;
    }
    item.quantity = Math.min(quantity, CartService.MAX_QUANTITY);
    CartService.saveItems(items);
    CartService.render();
  },

  remove: function (menuItemId) {
    CartService.saveItems(
      CartService.getItems().filter(function (item) {
        return item.menu_item_id != menuItemId;
      })
    );
    CartService.render();
  },

  clear: function () {
    localStorage.removeItem("cart");
    CartService.updateBadge();
  },

  count: function () {
    return CartService.getItems().reduce(function (sum, item) {
      return sum + item.quantity;
    }, 0);
  },

  total: function () {
    return CartService.getItems().reduce(function (sum, item) {
      return sum + item.price * item.quantity;
    }, 0);
  },

  updateBadge: function () {
    $("#cart-count").text(CartService.count());
  },

  initPage: function () {
    if (!$("#cart-items").length) return;
    if (AuthService.isAdmin()) {
      $("#cart-customer-group").removeClass("d-none");
      UserService.getCustomers(function (users) {
        let html = '<option value="">Select a customer</option>';
        users.forEach(function (user) {
          html += '<option value="' + user.id + '">' + Utils.escape(user.name) + " (" + Utils.escape(user.email) + ")</option>";
        });
        $("#cart-customer").html(html);
      });
    } else {
      $("#cart-customer-group").addClass("d-none");
    }
    CartService.refreshPrices();
  },

  refreshPrices: function () {
    MenuItemService.getAll(function (menuItems) {
      let items = CartService.getItems();
      let removed = [];
      items = items.filter(function (item) {
        let current = menuItems.find(function (menuItem) {
          return menuItem.id == item.menu_item_id;
        });
        if (!current || parseInt(current.is_available) !== 1) {
          removed.push(item.name);
          return false;
        }
        item.name = current.name;
        item.price = parseFloat(current.price);
        return true;
      });
      CartService.saveItems(items);
      if (removed.length) {
        toastr.warning("No longer available and removed from your cart: " + removed.join(", "));
      }
      CartService.render();
    }, function () {
      CartService.render();
    });
  },

  render: function () {
    let items = CartService.getItems();
    if (items.length === 0) {
      $("#cart-items").html(Utils.emptyRow(5, "Your cart is empty."));
      $("#cart-total").text(Utils.money(0));
      $("#cart-checkout").prop("disabled", true);
      return;
    }
    let html = "";
    items.forEach(function (item) {
      html +=
        "<tr>" +
        "<td>" + Utils.escape(item.name) + "</td>" +
        "<td>" + Utils.money(item.price) + "</td>" +
        '<td><input type="number" min="1" max="' + CartService.MAX_QUANTITY + '" class="form-control form-control-sm qty-input" value="' + item.quantity + '" onchange="CartService.setQuantity(' + item.menu_item_id + ', this.value)"></td>' +
        "<td>" + Utils.money(item.price * item.quantity) + "</td>" +
        '<td class="text-end"><button class="btn btn-sm btn-outline-danger" onclick="CartService.remove(' + item.menu_item_id + ')">Remove</button></td>' +
        "</tr>";
    });
    $("#cart-items").html(html);
    $("#cart-total").text(Utils.money(CartService.total()));
    $("#cart-checkout").prop("disabled", false);
  },

  checkout: function () {
    let items = CartService.getItems();
    if (items.length === 0) {
      toastr.warning("Your cart is empty.");
      return;
    }
    let order = {
      special_instructions: $("#cart-instructions").val().trim() || null,
      items: items.map(function (item) {
        return { menu_item_id: item.menu_item_id, quantity: item.quantity };
      })
    };
    if (AuthService.isAdmin()) {
      order.user_id = $("#cart-customer").val();
      if (!order.user_id) {
        toastr.warning("Please select the customer this order is for.");
        return;
      }
    }
    let button = $("#cart-checkout");
    Utils.setBusy(button, true);
    OrderService.create(
      order,
      function (created) {
        Utils.setBusy(button, false);
        CartService.clear();
        $("#cart-instructions").val("");
        toastr.success("Order #" + created.id + " has been placed. Total: " + Utils.money(created.total_amount));
        location.hash = AuthService.isAdmin() ? "admin-orders" : "orders";
      },
      function (xhr) {
        Utils.setBusy(button, false);
        Utils.showError(xhr, "Failed to place the order");
      }
    );
  }
};
