(function () {
  var STORAGE_KEY = "contacthub_contacts";
  var contacts = [];
  var editingId = null;
  var pendingAvatar = "";

  var GRADIENTS = ["g1", "g2", "g3", "g4", "g5", "g6", "g7", "g8"];
  var GROUP_CLASSES = {
    family: "tag-family",
    friends: "tag-friends",
    work: "tag-work",
    school: "tag-school",
    other: "tag-other"
  };

  var NAME_PATTERN = /^[a-zA-Z\u0600-\u06FF\s]{2,50}$/;
  var PHONE_PATTERN = /^(\+20|0020|20)?0?1[0125][0-9]{8}$/;
  var EMAIL_PATTERN = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;

  function escapeHtml(value) {
    var text = value === null || value === undefined ? "" : String(value);
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function readContacts() {
    var saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      contacts = [];
      return;
    }
    try {
      var parsed = JSON.parse(saved);
      contacts = parsed instanceof Array ? parsed : [];
    } catch (error) {
      contacts = [];
    }
  }

  function saveContacts() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
  }

  function makeId() {
    return "contact_" + new Date().getTime() + "_" + Math.floor(Math.random() * 1000);
  }

  function getInitials(fullName) {
    var parts = String(fullName || "").trim().split(/\s+/);
    var result = "";
    if (parts.length >= 2 && parts[0] && parts[parts.length - 1]) {
      result = parts[0].charAt(0).toUpperCase() + parts[parts.length - 1].charAt(0).toUpperCase();
    } else if (parts.length === 1 && parts[0]) {
      result = parts[0].charAt(0).toUpperCase();
    }
    return result;
  }

  function gradientFor(fullName) {
    var length = String(fullName || "").length;
    return GRADIENTS[length % GRADIENTS.length];
  }

  function avatarHtml(contact, size) {
    var boxClass = size === "large" ? "avatar-initials" : "fav-avatar";
    if (contact.avatar) {
      return '<img src="' + escapeHtml(contact.avatar) + '" alt="' + escapeHtml(contact.name) + '" class="' + (size === "large" ? "avatar-photo" : "fav-avatar") + '" />';
    }
    return '<div class="' + boxClass + " " + gradientFor(contact.name) + '">' + escapeHtml(getInitials(contact.name)) + "</div>";
  }

  function findContact(id) {
    var index;
    for (index = 0; index < contacts.length; index = index + 1) {
      if (contacts[index].id === id) {
        return contacts[index];
      }
    }
    return null;
  }

  function countFavorites() {
    var total = 0;
    var index;
    for (index = 0; index < contacts.length; index = index + 1) {
      if (contacts[index].isFavorite) {
        total = total + 1;
      }
    }
    return total;
  }

  function countEmergency() {
    var total = 0;
    var index;
    for (index = 0; index < contacts.length; index = index + 1) {
      if (contacts[index].isEmergency) {
        total = total + 1;
      }
    }
    return total;
  }

  function favoritesOnly() {
    var list = [];
    var index;
    for (index = 0; index < contacts.length; index = index + 1) {
      if (contacts[index].isFavorite) {
        list.push(contacts[index]);
      }
    }
    return list;
  }

  function emergencyOnly() {
    var list = [];
    var index;
    for (index = 0; index < contacts.length; index = index + 1) {
      if (contacts[index].isEmergency) {
        list.push(contacts[index]);
      }
    }
    return list;
  }

  function detailRow(chipClass, iconId, text) {
    return '<div class="detail-row"><div class="chip-lg ' + chipClass + '"><svg class="ico ico-xs"><use href="#' + iconId + '"></use></svg></div><span class="detail-text">' + escapeHtml(text) + "</span></div>";
  }

  function cardHtml(contact) {
    var html = "";
    var badges = "";
    var tag = "";
    var emergencyTag = "";
    var details = "";
    var mailButton = "";
    var favoriteClass = contact.isFavorite ? "act act-on-fav" : "act act-fav";
    var emergencyClass = contact.isEmergency ? "act act-on-emg" : "act act-emg";
    var favoriteIcon = contact.isFavorite ? "#i-star" : "#i-star-o";
    var emergencyIcon = contact.isEmergency ? "#i-heart" : "#i-heart-o";

    if (contact.group) {
      tag = '<span class="tag ' + (GROUP_CLASSES[contact.group] || "tag-other") + '">' + escapeHtml(contact.group) + "</span>";
    }
    if (contact.isEmergency) {
      emergencyTag = '<span class="tag-emg"><svg class="ico ico-xs"><use href="#i-heart"></use></svg>Emergency</span>';
    }
    if (tag || emergencyTag) {
      badges = '<div class="badges">' + tag + emergencyTag + "</div>";
    }
    if (contact.email) {
      details = details + detailRow("chip-violet", "i-mail", contact.email);
      mailButton = '<a class="act act-mail" href="mailto:' + escapeHtml(contact.email) + '" title="Email"><svg class="ico ico-xs"><use href="#i-mail"></use></svg></a>';
    }
    if (contact.address) {
      details = details + detailRow("chip-emerald", "i-pin", contact.address);
    }
    if (details) {
      details = '<div class="card-details">' + details + "</div>";
    }

    html = html + '<div class="col-12 col-sm-6"><div class="contact-card">';
    html = html + '<div class="card-body">';
    html = html + '<div class="card-head">';
    html = html + '<div class="avatar-wrap">' + avatarHtml(contact, "large");
    if (contact.isEmergency) {
      html = html + '<div class="dot-badge dot-emg"><svg class="ico"><use href="#i-heart"></use></svg></div>';
    }
    if (contact.isFavorite) {
      html = html + '<div class="dot-badge dot-fav"><svg class="ico"><use href="#i-star"></use></svg></div>';
    }
    html = html + "</div>";
    html = html + '<div class="card-main">';
    html = html + '<h3 class="contact-name">' + escapeHtml(contact.name) + "</h3>";
    html = html + '<div class="phone-row"><div class="chip chip-blue"><svg class="ico ico-xs"><use href="#i-phone"></use></svg></div><span class="muted-line">' + escapeHtml(contact.phone) + "</span></div>";
    html = html + "</div></div>";
    html = html + details;
    html = html + badges;
    html = html + "</div>";
    html = html + '<div class="card-foot">';
    html = html + '<div class="foot-group">';
    html = html + '<a class="act act-call" href="tel:' + escapeHtml(contact.phone) + '" title="Call"><svg class="ico ico-xs"><use href="#i-phone"></use></svg></a>';
    html = html + mailButton;
    html = html + "</div>";
    html = html + '<div class="foot-group">';
    html = html + '<button type="button" class="' + favoriteClass + '" data-action="favorite" data-id="' + escapeHtml(contact.id) + '" title="Favorite"><svg class="ico ico-xs"><use href="' + favoriteIcon + '"></use></svg></button>';
    html = html + '<button type="button" class="' + emergencyClass + '" data-action="emergency" data-id="' + escapeHtml(contact.id) + '" title="Emergency"><svg class="ico ico-xs"><use href="' + emergencyIcon + '"></use></svg></button>';
    html = html + '<button type="button" class="act act-edit" data-action="edit" data-id="' + escapeHtml(contact.id) + '" title="Edit"><svg class="ico ico-xs"><use href="#i-pen"></use></svg></button>';
    html = html + '<button type="button" class="act act-del" data-action="delete" data-id="' + escapeHtml(contact.id) + '" title="Delete"><svg class="ico ico-xs"><use href="#i-trash"></use></svg></button>';
    html = html + "</div></div></div></div>";
    return html;
  }

  function renderContacts(list) {
    var grid = document.getElementById("contactsGrid");
    var html = "";
    var index;

    if (!list || list.length === 0) {
      grid.innerHTML = '<div class="col-12"><div class="empty-state"><div class="empty-icon"><svg class="ico"><use href="#i-book"></use></svg></div><p class="empty-title">No contacts found</p><p class="empty-sub">Click "Add Contact" to get started</p></div></div>';
      return;
    }
    for (index = 0; index < list.length; index = index + 1) {
      html = html + cardHtml(list[index]);
    }
    grid.innerHTML = html;
  }

  function sideRowHtml(contact) {
    return '<a class="fav-row" href="tel:' + escapeHtml(contact.phone) + '">' +
      avatarHtml(contact, "small") +
      '<div class="fav-info"><h4 class="fav-name">' + escapeHtml(contact.name) + '</h4><p class="fav-phone">' + escapeHtml(contact.phone) + "</p></div>" +
      '<div class="call-mini"><svg class="ico ico-xs"><use href="#i-phone"></use></svg></div></a>';
  }

  function fillSideList(elementId, list, emptyText) {
    var box = document.getElementById(elementId);
    var html = "";
    var index;

    if (list.length === 0) {
      box.innerHTML = '<div class="side-empty">' + emptyText + "</div>";
      return;
    }
    for (index = 0; index < list.length; index = index + 1) {
      html = html + sideRowHtml(list[index]);
    }
    box.innerHTML = html;
  }

  function renderSideLists() {
    fillSideList("favoritesList", favoritesOnly(), "No favorites yet");
    fillSideList("favoritesListMobile", favoritesOnly(), "No favorites yet");
    fillSideList("emergencyList", emergencyOnly(), "No emergency contacts");
    fillSideList("emergencyListMobile", emergencyOnly(), "No emergency contacts");
  }

  function renderStats() {
    document.getElementById("totalCount").textContent = contacts.length;
    document.getElementById("favoritesCount").textContent = countFavorites();
    document.getElementById("emergencyCount").textContent = countEmergency();
    document.getElementById("contactsSub").textContent = "Manage and organize your " + contacts.length + " contacts";
  }

  function renderAll() {
    var search = document.getElementById("searchInput").value;
    renderContacts(filterContacts(search));
    renderSideLists();
    renderStats();
  }

  function filterContacts(search) {
    var term = String(search || "").trim().toLowerCase();
    var list = [];
    var index;
    var contact;
    if (!term) {
      return contacts;
    }
    for (index = 0; index < contacts.length; index = index + 1) {
      contact = contacts[index];
      if (String(contact.name).toLowerCase().indexOf(term) >= 0 ||
          String(contact.phone).toLowerCase().indexOf(term) >= 0 ||
          String(contact.email || "").toLowerCase().indexOf(term) >= 0) {
        list.push(contact);
      }
    }
    return list;
  }

  function showFieldError(fieldId, errorId, show) {
    var field = document.getElementById(fieldId);
    var error = document.getElementById(errorId);
    if (show) {
      field.classList.add("input-error");
      error.classList.remove("is-hidden");
    } else {
      field.classList.remove("input-error");
      error.classList.add("is-hidden");
    }
  }

  function clearFieldErrors() {
    showFieldError("contactName", "contactNameError", false);
    showFieldError("contactPhone", "contactPhoneError", false);
    showFieldError("contactEmail", "contactEmailError", false);
  }

  function showModal() {
    var element = document.getElementById("contactModal");
    if (window.bootstrap && window.bootstrap.Modal) {
      window.bootstrap.Modal.getOrCreateInstance(element).show();
    } else {
      element.classList.add("show");
      element.style.display = "block";
    }
  }

  function hideModal() {
    var element = document.getElementById("contactModal");
    if (window.bootstrap && window.bootstrap.Modal) {
      window.bootstrap.Modal.getOrCreateInstance(element).hide();
    } else {
      element.classList.remove("show");
      element.style.display = "none";
    }
  }

  function openModal(contact) {
    clearFieldErrors();
    document.getElementById("contactForm").reset();
    pendingAvatar = "";
    if (contact) {
      editingId = contact.id;
      document.getElementById("modalTitle").textContent = "Edit Contact";
      document.getElementById("saveBtn").innerHTML = '<svg class="ico ico-xs"><use href="#i-check"></use></svg>Update Contact';
      document.getElementById("contactId").value = contact.id;
      document.getElementById("contactName").value = contact.name;
      document.getElementById("contactPhone").value = contact.phone;
      document.getElementById("contactEmail").value = contact.email || "";
      document.getElementById("contactAddress").value = contact.address || "";
      document.getElementById("contactNotes").value = contact.notes || "";
      document.getElementById("contactGroup").value = contact.group || "";
      document.getElementById("contactFavorite").checked = !!contact.isFavorite;
      document.getElementById("contactEmergency").checked = !!contact.isEmergency;
      pendingAvatar = contact.avatar || "";
      setAvatarPreview(contact.avatar, contact.name);
    } else {
      editingId = null;
      document.getElementById("modalTitle").textContent = "Add New Contact";
      document.getElementById("saveBtn").innerHTML = '<svg class="ico ico-xs"><use href="#i-check"></use></svg>Save Contact';
      document.getElementById("contactId").value = "";
      setAvatarPreview("", "");
    }
    showModal();
  }

  function closeModal() {
    hideModal();
    editingId = null;
    pendingAvatar = "";
    clearFieldErrors();
  }

  function setAvatarPreview(avatar, name) {
    var preview = document.getElementById("avatarPreview");
    if (avatar) {
      preview.innerHTML = '<img src="' + escapeHtml(avatar) + '" alt="' + escapeHtml(name) + '" />';
      return;
    }
    preview.innerHTML = '<svg class="ico ico-lg"><use href="#i-user"></use></svg>';
  }

  function validateForm() {
    var name = document.getElementById("contactName").value.trim();
    var phone = document.getElementById("contactPhone").value.trim();
    var email = document.getElementById("contactEmail").value.trim();
    var address = document.getElementById("contactAddress").value.trim();
    var notes = document.getElementById("contactNotes").value.trim();
    var group = document.getElementById("contactGroup").value;
    var index;
    var duplicate = null;

    clearFieldErrors();

    if (!name) {
      showFieldError("contactName", "contactNameError", true);
      notify("error", "Name Required", "Please enter the contact name.");
      return null;
    }
    if (!NAME_PATTERN.test(name)) {
      showFieldError("contactName", "contactNameError", true);
      notify("error", "Invalid Name", "Name should contain only letters and spaces (2-50 characters).");
      return null;
    }
    if (!phone) {
      showFieldError("contactPhone", "contactPhoneError", true);
      notify("error", "Phone Required", "Please enter the phone number.");
      return null;
    }
    if (!PHONE_PATTERN.test(phone)) {
      showFieldError("contactPhone", "contactPhoneError", true);
      notify("error", "Invalid Phone", "Please enter a valid Egyptian phone number.");
      return null;
    }
    for (index = 0; index < contacts.length; index = index + 1) {
      if (contacts[index].phone.replace(/[\s\-()]/g, "") === phone.replace(/[\s\-()]/g, "") && contacts[index].id !== editingId) {
        duplicate = contacts[index];
      }
    }
    if (duplicate) {
      showFieldError("contactPhone", "contactPhoneError", true);
      notify("error", "Duplicate Number", "This number is already saved for " + duplicate.name + ".");
      return null;
    }
    if (email && !EMAIL_PATTERN.test(email)) {
      showFieldError("contactEmail", "contactEmailError", true);
      notify("error", "Invalid Email", "Please enter a valid email address.");
      return null;
    }

    return {
      name: name,
      phone: phone,
      email: email,
      address: address,
      notes: notes,
      group: group,
      avatar: pendingAvatar,
      isFavorite: document.getElementById("contactFavorite").checked,
      isEmergency: document.getElementById("contactEmergency").checked
    };
  }

  function handleSubmit(event) {
    var values = validateForm();
    var contact;
    var index;
    event.preventDefault();
    if (!values) {
      return;
    }
    if (editingId) {
      contact = findContact(editingId);
      if (contact) {
        for (index in values) {
          if (values.hasOwnProperty(index)) {
            contact[index] = values[index];
          }
        }
      }
      saveContacts();
      renderAll();
      closeModal();
      notify("success", "Updated!", "Contact has been updated successfully.");
      return;
    }
    contact = {
      id: makeId(),
      name: values.name,
      phone: values.phone,
      email: values.email,
      address: values.address,
      notes: values.notes,
      group: values.group,
      avatar: values.avatar,
      isFavorite: values.isFavorite,
      isEmergency: values.isEmergency
    };
    contacts.push(contact);
    saveContacts();
    renderAll();
    closeModal();
    notify("success", "Added!", "Contact has been added successfully.");
  }

  function askDelete(id) {
    var contact = findContact(id);
    if (!contact) {
      return;
    }
    askConfirm("Delete Contact?", 'Are you sure you want to delete "' + contact.name + '"? This action cannot be undone.', "Yes, delete it!", function () {
      removeContact(id);
    });
  }

  function removeContact(id) {
    var kept = [];
    var index;
    for (index = 0; index < contacts.length; index = index + 1) {
      if (contacts[index].id !== id) {
        kept.push(contacts[index]);
      }
    }
    contacts = kept;
    saveContacts();
    renderAll();
    notify("success", "Deleted!", "Contact has been deleted.");
  }

  function toggleFavorite(id) {
    var contact = findContact(id);
    if (!contact) {
      return;
    }
    contact.isFavorite = !contact.isFavorite;
    saveContacts();
    renderAll();
    if (contact.isFavorite) {
      notifyToast("success", contact.name + " added to favorites");
    } else {
      notifyToast("info", contact.name + " removed from favorites");
    }
  }

  function toggleEmergency(id) {
    var contact = findContact(id);
    if (!contact) {
      return;
    }
    contact.isEmergency = !contact.isEmergency;
    saveContacts();
    renderAll();
    if (contact.isEmergency) {
      notifyToast("success", contact.name + " added to emergency");
    } else {
      notifyToast("info", contact.name + " removed from emergency");
    }
  }

  function notify(type, title, text) {
    if (window.Swal) {
      window.Swal.fire({
        icon: type,
        title: title,
        text: text,
        timer: type === "success" ? 1600 : 2200,
        showConfirmButton: false
      });
      return;
    }
    fallbackAlert(type, title, text);
  }

  function notifyToast(type, title) {
    if (window.Swal) {
      window.Swal.fire({
        toast: true,
        position: "top-end",
        icon: type,
        title: title,
        showConfirmButton: false,
        timer: 1500,
        timerProgressBar: false
      });
      return;
    }
    fallbackAlert(type, title, "");
  }

  function fallbackAlert(type, title, text) {
    var icon = document.getElementById("alertIcon");
    var iconId = type === "success" ? "#i-check" : (type === "error" ? "#i-warning" : "#i-bell");
    icon.className = "confirm-icon alert-" + type;
    icon.innerHTML = '<svg class="ico ico-lg"><use href="' + iconId + '"></use></svg>';
    document.getElementById("alertTitle").textContent = title;
    document.getElementById("alertText").textContent = text;
    document.getElementById("alertBox").classList.remove("is-hidden");
    if (alertTimer) {
      clearTimeout(alertTimer);
    }
    alertTimer = setTimeout(closeAlert, 1900);
  }

  function closeAlert() {
    document.getElementById("alertBox").classList.add("is-hidden");
  }

  var confirmCallback = null;
  var alertTimer = null;

  function askConfirm(title, text, okText, callback) {
    if (window.Swal) {
      window.Swal.fire({
        icon: "warning",
        title: title,
        text: text,
        showCancelButton: true,
        confirmButtonText: okText,
        cancelButtonText: "Cancel",
        confirmButtonColor: "#e11d48",
        cancelButtonColor: "#6b7280",
        reverseButtons: true
      }).then(function (result) {
        if (result.isConfirmed) {
          callback();
        }
      });
      return;
    }
    confirmCallback = callback;
    document.getElementById("confirmTitle").textContent = title;
    document.getElementById("confirmText").textContent = text;
    document.getElementById("confirmOk").textContent = okText;
    document.getElementById("confirmBox").classList.remove("is-hidden");
  }

  function closeConfirm() {
    document.getElementById("confirmBox").classList.add("is-hidden");
    confirmCallback = null;
  }

  function handleAvatarChange(event) {
    var file = event.target.files[0];
    var reader;
    if (!file) {
      return;
    }
    if (file.size > 300000) {
      notify("error", "Image Too Large", "Please choose an image smaller than 300 KB.");
      event.target.value = "";
      return;
    }
    reader = new FileReader();
    reader.onload = function (loadEvent) {
      pendingAvatar = loadEvent.target.result;
      setAvatarPreview(pendingAvatar, document.getElementById("contactName").value);
    };
    reader.readAsDataURL(file);
  }

  function findActionNode(node) {
    var current = node;
    while (current && current !== document) {
      if (current.getAttribute && current.getAttribute("data-action")) {
        return current;
      }
      current = current.parentNode;
    }
    return null;
  }

  function handleGridClick(event) {
    var node = findActionNode(event.target);
    var action;
    if (!node) {
      return;
    }
    action = node.getAttribute("data-action");
    if (action === "favorite") {
      toggleFavorite(node.getAttribute("data-id"));
    } else if (action === "emergency") {
      toggleEmergency(node.getAttribute("data-id"));
    } else if (action === "edit") {
      openModal(findContact(node.getAttribute("data-id")));
    } else if (action === "delete") {
      askDelete(node.getAttribute("data-id"));
    }
  }

  function startApp() {
    readContacts();
    renderAll();
    document.getElementById("addContactBtn").addEventListener("click", function () {
      openModal(null);
    });
    document.getElementById("contactModal").addEventListener("shown.bs.modal", function () {
      document.getElementById("contactName").focus();
    });
    document.getElementById("contactModal").addEventListener("hidden.bs.modal", function () {
      editingId = null;
      pendingAvatar = "";
    });
    document.getElementById("contactForm").addEventListener("submit", handleSubmit);
    document.getElementById("contactsGrid").addEventListener("click", handleGridClick);
    document.getElementById("searchInput").addEventListener("input", function () {
      renderContacts(filterContacts(document.getElementById("searchInput").value));
    });
    document.getElementById("avatarInput").addEventListener("change", handleAvatarChange);
    document.getElementById("confirmOk").addEventListener("click", function () {
      var callback = confirmCallback;
      closeConfirm();
      if (callback) {
        callback();
      }
    });
    document.getElementById("confirmCancel").addEventListener("click", closeConfirm);
    document.getElementById("alertBackdrop").addEventListener("click", closeAlert);
  }

  document.addEventListener("DOMContentLoaded", startApp);
})();
