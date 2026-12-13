// live preview of a reading's result.
// this is a preview only: the server recalculates the result when the form
// is submitted, using the same validation and checking function.

document.querySelectorAll("form[data-check-url]").forEach(function (form) {
  var type = form.querySelector('[name="test_type"]');
  var value = form.querySelector('[name="value"]');
  var output = form.querySelector(".live-result");

  // skip incomplete forms rather than throwing an error.
  if (!type || !value || !output) return;

  var timer = null;
  var latestRequest = 0;
  var controller = null;
  var checkUrl = form.getAttribute("data-check-url");

  function show(message, kind) {
    output.textContent = message;
    output.className = "live-result" + (kind ? " " + kind : "");
  }

  function update() {
    var reading = value.value.trim();

    // clear stale feedback when the reading is empty.
    if (reading === "") {
      latestRequest += 1;
      if (controller) controller.abort();
      show("", "");
      return;
    }

    var requestId = ++latestRequest;

    // cancel an older request if the user changes the input quickly.
    if (controller) controller.abort();
    controller = new AbortController();

    var params = new URLSearchParams({
      test_type: type.value,
      value: reading,
    });

    fetch(checkUrl + "?" + params.toString(), {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    })
      .then(function (response) {
        return response.json().then(function (data) {
          if (!response.ok && data && data.ok === undefined) {
            data.ok = false;
          }
          return data;
        });
      })
      .then(function (data) {
        // ignore responses belonging to older input values.
        if (requestId !== latestRequest) return;

        if (!data.ok) {
          show(data.error || "Cannot check this reading.", "bad");
          return;
        }

        show(data.message, data.result);
      })
      .catch(function (error) {
        if (error.name === "AbortError") return;

        if (requestId === latestRequest) {
          show(
            "Preview unavailable. The reading will still be checked when saved.",
            "",
          );
        }
      });
  }

  type.addEventListener("change", update);

  value.addEventListener("input", function () {
    window.clearTimeout(timer);
    timer = window.setTimeout(update, 250);
  });

  // also refresh the preview if the browser restores a form value.
  if (value.value.trim() !== "") update();
});
