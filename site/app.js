(function () {
  var listEl = document.getElementById("list");
  var titleEl = document.getElementById("title");
  var kickerEl = document.getElementById("kicker");
  var pathEl = document.getElementById("path");
  var codeEl = document.getElementById("code");
  var copyBtn = document.getElementById("copy");
  var queryEl = document.getElementById("q");

  var catalog = [];
  var current = null;
  var currentCode = "";

  function groupOrder(item) {
    if (item.editor === "cell") return 0;
    if (item.editor === "word") return 1;
    if (item.editor === "slide") return 2;
    return 3;
  }

  function filtered() {
    var q = queryEl.value.trim().toLowerCase();
    return catalog.filter(function (item) {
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
    openItem(found || catalog[0]);
  }

  copyBtn.addEventListener("click", function () {
    if (!currentCode) return;
    navigator.clipboard.writeText(currentCode).then(function () {
      copyBtn.textContent = "Скопировано";
      setTimeout(function () { copyBtn.textContent = "Скопировать"; }, 1200);
    });
  });

  queryEl.addEventListener("input", renderList);
  window.addEventListener("hashchange", openFromHash);

  fetch("examples/catalog.json")
    .then(function (response) { return response.json(); })
    .then(function (data) {
      catalog = data;
      openFromHash();
    })
    .catch(function () {
      listEl.innerHTML = '<p class="empty">Каталог не открылся. Запустите сайт из корня: npx serve .</p>';
    });
})();
