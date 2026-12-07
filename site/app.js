(function () {
  var listEl = document.getElementById("list");
  var titleEl = document.getElementById("title");
  var kickerEl = document.getElementById("kicker");
  var pathEl = document.getElementById("path");
  var codeEl = document.getElementById("code");
  var copyBtn = document.getElementById("copy");
  var queryEl = document.getElementById("q");
  var countEl = document.getElementById("count");
  var filterEl = document.getElementById("filters");

  var catalog = [];
  var current = null;
  var currentCode = "";
  var editorFilter = "all";

  function groupOrder(item) {
    if (item.editor === "cell") return 0;
    if (item.editor === "word") return 1;
    if (item.editor === "slide") return 2;
    return 3;
  }

  function filtered() {
    var q = queryEl.value.trim().toLowerCase();
    return catalog.filter(function (item) {
      if (editorFilter !== "all" && item.editor !== editorFilter) return false;
      if (!q) return true;
      return (item.title + " " + item.editorLabel + " " + item.file).toLowerCase().indexOf(q) !== -1;
    });
  }

  function renderList() {
    var items = filtered().slice().sort(function (a, b) {
      return groupOrder(a) - groupOrder(b) || a.title.localeCompare(b.title, "ru");
    });
    listEl.innerHTML = "";
    if (!items.length) {
      listEl.innerHTML = '<p class="empty">Ничего не нашлось</p>';
      return;
    }
    var lastGroup = "";
    items.forEach(function (item) {
      if (item.editorLabel !== lastGroup) {
        lastGroup = item.editorLabel;
        var group = document.createElement("div");
        group.className = "group";
        group.textContent = lastGroup;
        listEl.appendChild(group);
      }
      var button = document.createElement("button");
      button.type = "button";
      button.className = "item" + (current && current.file === item.file ? " active" : "");
      button.textContent = item.title;
      button.addEventListener("click", function () {
        location.hash = encodeURI(item.editor + "/" + item.id);
        openItem(item);
      });
      listEl.appendChild(button);
    });
  }

  function markFilters() {
    var buttons = filterEl.querySelectorAll("button");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].classList.toggle("active", buttons[i].getAttribute("data-editor") === editorFilter);
    }
  }

  function openItem(item) {
    current = item;
    titleEl.textContent = item.title;
    kickerEl.textContent = item.editorLabel;
    pathEl.textContent = item.file;
    codeEl.textContent = "Загрузка…";
    renderList();
    fetch(item.file)
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.text();
      })
      .then(function (text) {
        currentCode = text;
        codeEl.textContent = text;
      })
      .catch(function () {
        currentCode = "";
        codeEl.textContent = "Не удалось открыть файл. Запустите сайт из корня репозитория: npx serve .";
      });
  }

  function openFromHash() {
    var raw = decodeURIComponent(location.hash.replace(/^#/, ""));
    var parts = raw.split("/");
    var found = catalog.find(function (item) {
      return item.editor === parts[0] && item.id === parts[1];
    });
    var pool = filtered();
    if (found && pool.indexOf(found) === -1) found = null;
    openItem(found || pool[0] || catalog[0]);
  }

  copyBtn.addEventListener("click", function () {
    if (!currentCode) return;
    navigator.clipboard.writeText(currentCode).then(function () {
      copyBtn.setAttribute("data-done", "1");
      setTimeout(function () { copyBtn.removeAttribute("data-done"); }, 900);
    });
  });

  queryEl.addEventListener("input", function () {
    var items = filtered();
    if (!current || items.indexOf(current) === -1) {
      if (items[0]) openItem(items[0]);
      else renderList();
      return;
    }
    renderList();
  });

  filterEl.addEventListener("click", function (event) {
    var button = event.target.closest("button");
    if (!button) return;
    editorFilter = button.getAttribute("data-editor");
    markFilters();
    var items = filtered();
    if (!current || items.indexOf(current) === -1) {
      if (items[0]) {
        location.hash = encodeURI(items[0].editor + "/" + items[0].id);
        openItem(items[0]);
      } else {
        renderList();
      }
      return;
    }
    renderList();
  });

  window.addEventListener("hashchange", openFromHash);

  fetch("examples/catalog.json")
    .then(function (response) { return response.json(); })
    .then(function (data) {
      catalog = data;
      countEl.textContent = String(catalog.length);
      openFromHash();
    })
    .catch(function () {
      listEl.innerHTML = '<p class="empty">Каталог не открылся. Запустите сайт из корня: npx serve .</p>';
    });
})();
