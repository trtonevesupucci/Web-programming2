let OrderItemService = {
  create: function (data, callback, error_callback) {
    RestClient.post("order-items", data, callback, error_callback);
  },

  update: function (id, data, callback, error_callback) {
    RestClient.put("order-items/" + id, data, callback, error_callback);
  },

  remove: function (id, callback, error_callback) {
    RestClient.delete("order-items/" + id, null, callback, error_callback);
  },

  getMostOrdered: function (limit, callback, error_callback) {
    RestClient.get("order-items/most-ordered?limit=" + limit, callback, error_callback);
  },

  afterChange: function (orderId, message) {
    toastr.success(message);
    OrderService.openDetails(orderId);
    OrderService.changed();
  },

  changeQuantity: function (itemId, quantity, orderId) {
    quantity = parseInt(quantity);
    if (isNaN(quantity) || quantity < 1 || quantity > 50) {
      toastr.warning("Quantity must be between 1 and 50.");
      OrderService.openDetails(orderId);
      return;
    }
    OrderItemService.update(
      itemId,
      { quantity: quantity },
      function () {
        OrderItemService.afterChange(orderId, "Quantity updated");
      },
      function (xhr) {
        Utils.showError(xhr, "Failed to update the quantity");
        OrderService.openDetails(orderId);
      }
    );
  },

  removeItem: function (itemId, orderId) {
    OrderItemService.remove(
      itemId,
      function () {
        OrderItemService.afterChange(orderId, "Item removed");
      },
      function (xhr) {
        Utils.showError(xhr, "Failed to remove the item");
      }
    );
  },

  addItem: function (orderId) {
    let menuItemId = $("#order-add-item").val();
    let quantity = parseInt($("#order-add-quantity").val());
    if (!menuItemId) {
      toastr.warning("Please choose a dish to add.");
      return;
    }
    if (isNaN(quantity) || quantity < 1 || quantity > 50) {
      toastr.warning("Quantity must be between 1 and 50.");
      return;
    }
    OrderItemService.create(
      { order_id: orderId, menu_item_id: menuItemId, quantity: quantity },
      function () {
        OrderItemService.afterChange(orderId, "Item added");
      },
      function (xhr) {
        Utils.showError(xhr, "Failed to add the item");
      }
    );
  }
};
