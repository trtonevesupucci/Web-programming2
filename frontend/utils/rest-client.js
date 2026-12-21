let RestClient = {
  onUnauthorized: null,

  request: function (url, method, data, callback, error_callback) {
    let token = localStorage.getItem("user_token");
    let options = {
      url: Constants.PROJECT_BASE_URL + url,
      type: method,
      dataType: "json",
      headers: token ? { Authorization: "Bearer " + token } : {}
    };
    if (method !== "GET" && data !== null && data !== undefined) {
      options.contentType = "application/json";
      options.data = JSON.stringify(data);
    }

    $.ajax(options)
      .done(function (response) {
        if (callback) callback(response);
      })
      .fail(function (jqXHR) {
        if (jqXHR.status === 401 && url.indexOf("auth/login") !== 0) {
          jqXHR.handled = true;
          if (RestClient.onUnauthorized) RestClient.onUnauthorized();
        } else if (jqXHR.status === 403) {
          jqXHR.handled = true;
          toastr.error("You do not have permission to perform this action.");
        } else if (jqXHR.status === 0) {
          jqXHR.handled = true;
          toastr.error("The server cannot be reached. Please try again later.");
        }

        if (error_callback) {
          error_callback(jqXHR);
        } else {
          Utils.showError(jqXHR);
        }
      });
  },

  get: function (url, callback, error_callback) {
    RestClient.request(url, "GET", null, callback, error_callback);
  },

  post: function (url, data, callback, error_callback) {
    RestClient.request(url, "POST", data, callback, error_callback);
  },

  put: function (url, data, callback, error_callback) {
    RestClient.request(url, "PUT", data, callback, error_callback);
  },

  patch: function (url, data, callback, error_callback) {
    RestClient.request(url, "PATCH", data, callback, error_callback);
  },

  delete: function (url, data, callback, error_callback) {
    RestClient.request(url, "DELETE", data, callback, error_callback);
  }
};
