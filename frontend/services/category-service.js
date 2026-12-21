let CategoryService = {
  getAll: function (callback, error_callback) {
    RestClient.get("categories", callback, error_callback);
  },

  getById: function (id, callback) {
    RestClient.get("categories/" + id, callback);
  },

  create: function (data, callback, error_callback) {
    RestClient.post("categories", data, callback, error_callback);
  },

  update: function (id, data, callback, error_callback) {
    RestClient.put("categories/" + id, data, callback, error_callback);
  },

  remove: function (id, callback, error_callback) {
    RestClient.delete("categories/" + id, null, callback, error_callback);
  },

  initAdminPage: function () {
    let $form = $("#category-form");
    if (!$form.length) return;
    $form.validate({
      rules: {
        name: { required: true, minlength: 2, maxlength: 100 },
        description: { maxlength: 1000 }
      },
      submitHandler: function (form) {
        CategoryService.save(Utils.formToObject(form), $(form).find("button[type=submit]"));
      }
    });
    CategoryService.loadTable();
  },

  loadTable: function () {
    CategoryService.getAll(function (data) {
      Utils.datatable(
        "categories-table",
        [
          { data: "id", title: "ID" },
          { data: "name", title: "Name", render: Utils.escape },
          { data: "description", title: "Description", render: Utils.escape },
          { data: "item_count", title: "Menu items" },
          {
            data: null,
            title: "Actions",
            orderable: false,
            render: function (data, type, row) {
              return (
                '<div class="d-flex gap-2">' +
                '<button class="btn btn-sm btn-outline-primary" onclick="CategoryService.openModal(' + row.id + ')">Edit</button>' +
                '<button class="btn btn-sm btn-outline-danger" onclick="CategoryService.confirmDelete(' + row.id + ')">Delete</button>' +
                "</div>"
              );
            }
          }
        ],
        data,
        10,
        [[0, "asc"]]
      );
      CategoryService.rows = data;
    });
  },

  openModal: function (id) {
    let $form = $("#category-form");
    $form.trigger("reset");
    $form.validate().resetForm();
    $form.find("[name=id]").val("");
    $("#category-modal-title").text(id ? "Edit category" : "Add category");
    if (id) {
      CategoryService.getById(id, function (category) {
        $form.find("[name=id]").val(category.id);
        $form.find("[name=name]").val(category.name);
        $form.find("[name=description]").val(category.description);
        $("#category-modal").modal("show");
      });
    } else {
      $("#category-modal").modal("show");
    }
  },

  save: function (data, button) {
    let payload = { name: data.name, description: data.description || null };
    let done = function () {
      Utils.setBusy(button, false);
      $("#category-modal").modal("hide");
      toastr.success(data.id ? "Category updated" : "Category added");
      CategoryService.loadTable();
    };
    let fail = function (xhr) {
      Utils.setBusy(button, false);
      Utils.showError(xhr, "Failed to save category");
    };
    Utils.setBusy(button, true);
    if (data.id) {
      CategoryService.update(data.id, payload, done, fail);
    } else {
      CategoryService.create(payload, done, fail);
    }
  },

  confirmDelete: function (id) {
    let category = (CategoryService.rows || []).find(function (row) {
      return row.id == id;
    });
    Utils.confirm(
      "Delete category <strong>" + Utils.escape(category ? category.name : "#" + id) + "</strong>?",
      function () {
        CategoryService.remove(
          id,
          function () {
            toastr.success("Category deleted");
            CategoryService.loadTable();
          },
          function (xhr) {
            Utils.showError(xhr, "Failed to delete category");
          }
        );
      },
      "Delete"
    );
  }
};
