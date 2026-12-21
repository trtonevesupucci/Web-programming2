let RecipeService = {
  getRandom: function (callback, error_callback) {
    RestClient.get("external/recipes/random", callback, error_callback);
  },

  search: function (name, callback, error_callback) {
    RestClient.get("external/recipes/search?name=" + encodeURIComponent(name), callback, error_callback);
  },

  getById: function (id, callback, error_callback) {
    RestClient.get("external/recipes/" + id, callback, error_callback);
  },

  initWidget: function () {
    if (!$("#recipe-card").length) return;
    $("#recipe-search-form")
      .off("submit")
      .on("submit", function (e) {
        e.preventDefault();
        RecipeService.searchRecipes($("#recipe-search").val());
      });
    RecipeService.loadRandom();
  },

  loading: function () {
    $("#recipe-card").html('<div class="text-center py-5"><div class="spinner-border text-warning"></div></div>');
  },

  unavailable: function (xhr) {
    $("#recipe-card").html(
      '<div class="alert alert-warning mb-0">' +
        Utils.escape(Utils.errorMessage(xhr, "Recipe inspiration is currently unavailable. Please try again later.")) +
        "</div>"
    );
  },

  loadRandom: function () {
    RecipeService.loading();
    RecipeService.getRandom(RecipeService.render, RecipeService.unavailable);
  },

  show: function (id) {
    RecipeService.loading();
    $("html, body").animate({ scrollTop: $("#recipe-card").offset().top - 90 }, 200);
    RecipeService.getById(id, RecipeService.render, RecipeService.unavailable);
  },

  render: function (recipe) {
    let ingredients = recipe.ingredients
      .map(function (ingredient) {
        return "<li>" + Utils.escape(ingredient.measure) + " " + Utils.escape(ingredient.name) + "</li>";
      })
      .join("");
    let tags = [recipe.category, recipe.area]
      .filter(Boolean)
      .map(function (tag) {
        return '<span class="badge text-bg-light me-1">' + Utils.escape(tag) + "</span>";
      })
      .join("");

    $("#recipe-card").html(
      '<div class="row g-4">' +
        '<div class="col-md-5">' +
        (recipe.thumbnail ? '<img src="' + Utils.escape(recipe.thumbnail) + '" class="recipe-thumb" alt="' + Utils.escape(recipe.name) + '">' : "") +
        "</div>" +
        '<div class="col-md-7">' +
        '<h4 class="mb-1">' + Utils.escape(recipe.name) + "</h4>" +
        '<div class="mb-3">' + tags + "</div>" +
        '<h6>Ingredients</h6><ul class="small columns-2 mb-3">' + ingredients + "</ul>" +
        '<h6>Instructions</h6><p class="small recipe-instructions">' + Utils.escape(recipe.instructions) + "</p>" +
        (recipe.youtube ? '<a href="' + Utils.escape(recipe.youtube) + '" target="_blank" rel="noopener" class="btn btn-sm btn-outline-danger">Watch on YouTube</a>' : "") +
        "</div></div>"
    );
  },

  searchRecipes: function (name) {
    name = (name || "").trim();
    if (name.length < 2) {
      toastr.warning("Type at least 2 letters to search recipes.");
      return;
    }
    $("#recipe-results").html('<div class="text-center py-3"><div class="spinner-border spinner-border-sm text-warning"></div></div>');
    RecipeService.search(
      name,
      function (recipes) {
        if (recipes.length === 0) {
          $("#recipe-results").html('<p class="text-muted small mb-0">No recipes found for "' + Utils.escape(name) + '".</p>');
          return;
        }
        let html = "";
        recipes.slice(0, 8).forEach(function (recipe) {
          html +=
            '<button type="button" class="list-group-item list-group-item-action d-flex align-items-center gap-2" onclick="RecipeService.show(' + recipe.id + ')">' +
            (recipe.thumbnail ? '<img src="' + Utils.escape(recipe.thumbnail) + '/preview" width="40" height="40" class="rounded" alt="">' : "") +
            "<span>" + Utils.escape(recipe.name) + "</span></button>";
        });
        $("#recipe-results").html('<div class="list-group">' + html + "</div>");
      },
      function (xhr) {
        $("#recipe-results").html('<div class="alert alert-warning small mb-0">' + Utils.escape(Utils.errorMessage(xhr, "Recipe search is currently unavailable.")) + "</div>");
      }
    );
  }
};
