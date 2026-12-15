// Private reports with resumable image/video attachments. Access is enforced by Firebase rules.
export const DEVICES = ["Computer", "Mobile", "Tablet", "Other"];
const MAX_FILES = 8;
const MAX_FILE_BYTES = 1024 * 1024 * 1024;

export function flattenReports(data, admin, uid) {
  const groups = admin ? Object.entries(data || {}) : [[uid, data || {}]];
  return groups.flatMap(([owner, reports]) =>
    Object.entries(reports || {})
      .filter(([, report]) => report && report.details)
      .map(([id, report]) => ({ owner, id, ...report }))
  ).sort((a, b) => (b.details.createdAt || 0) - (a.details.createdAt || 0));
}

export function createContact({
  db, ref, update, push, onValue, serverTimestamp, identity,
  storage, storageRef, uploadBytesResumable, getDownloadURL, deleteObject
}) {
  const el = (tag, txt, cls) => {
    const node = document.createElement(tag);
    if (txt !== undefined) node.textContent = txt;
    if (cls) node.className = cls;
    return node;
  };
  const panel = el("dialog", undefined, "contact99");
  panel.setAttribute("aria-label", "Contact");
  document.body.append(panel);

  let stop = null, rows = [], selected = null, tab = "list";
  let session = null, filter = "All", search = "", epoch = 0, reportCategory = "Bug report";

  const button = (txt, fn) => {
    const node = el("button", txt);
    node.type = "button";
    node.onclick = fn;
    return node;
  };
  const close = () => {
    epoch++;
    if (stop) stop();
    stop = null;
    session = null;
    rows = [];
    selected = null;
    panel.replaceChildren();
    if (panel.open) panel.close();
  };
  panel.addEventListener("cancel", event => {
    event.preventDefault();
    close();
  });

  const label = (txt, node) => {
    const wrapper = el("label", txt);
    wrapper.append(node);
    return wrapper;
  };

  function fileInput() {
    const input = el("input");
    input.type = "file";
    input.accept = "image/*,video/*";
    input.multiple = true;
    return input;
  }

  function validateFiles(files) {
    if (files.length > MAX_FILES) throw new Error("Attach up to " + MAX_FILES + " files at a time.");
    for (const file of files) {
      if (!(file.type.startsWith("image/") || file.type.startsWith("video/"))) {
        throw new Error("Only image and video files can be attached.");
      }
      if (file.size > MAX_FILE_BYTES) {
        throw new Error("Each attachment must be 1 GB or smaller: " + file.name);
      }
    }
  }

  async function uploadFiles(files, ownerUid, reportId, scope, progressNode, uploaderUid) {
    const uploaded = [];
    for (let index = 0; index < files.length; index++) {
      const file = files[index];
      const fileId = crypto.randomUUID();
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100) || "attachment";
      const path = "reports/" + ownerUid + "/" + reportId + "/" + scope + "/" + fileId + "-" + safeName;
      const target = storageRef(storage, path);
      const task = uploadBytesResumable(target, file, { contentType: file.type });
      await new Promise((resolve, reject) => {
        task.on("state_changed", snapshot => {
          const percent = Math.round(snapshot.bytesTransferred / Math.max(1, snapshot.totalBytes) * 100);
          progressNode.textContent = "Uploading " + (index + 1) + "/" + files.length + ": " + file.name + " · " + percent + "%";
        }, reject, async () => {
          try {
            const url = await getDownloadURL(task.snapshot.ref);
            uploaded.push({
              id: fileId,
              name: file.name,
              path,
              url,
              contentType: file.type,
              size: file.size,
              uploadedBy: uploaderUid,
              uploadedAt: serverTimestamp()
            });
            resolve();
          } catch (error) {
            reject(error);
          }
        });
      });
    }
    progressNode.textContent = uploaded.length ? uploaded.length + " attachment(s) uploaded." : "";
    return uploaded;
  }

  function attachmentMap(items) {
    const result = {};
    for (const item of items) {
      const copy = { ...item };
      delete copy.id;
      result[item.id] = copy;
    }
    return result;
  }

  async function deleteUploaded(items) {
    for (const item of items) {
      try { await deleteObject(storageRef(storage, item.path)); } catch (_) {}
    }
  }

  function renderAttachments(container, data) {
    const items = Object.values(data || {});
    if (!items.length) return;
    const list = el("div", undefined, "contact99-attachments");
    for (const item of items) {
      const card = el("div", undefined, "contact99-attachment");
      if (item.contentType && item.contentType.startsWith("image/")) {
        const image = el("img");
        image.src = item.url;
        image.alt = item.name || "Report attachment";
        image.loading = "lazy";
        card.append(image);
      } else if (item.contentType && item.contentType.startsWith("video/")) {
        const video = el("video");
        video.controls = true;
        video.preload = "metadata";
        video.src = item.url;
        card.append(video);
      }
      const link = el("a", (item.name || "Attachment") + " · " + formatBytes(item.size || 0));
      link.href = item.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      card.append(link);
      list.append(card);
    }
    container.append(list);
  }

  function formatBytes(value) {
    if (value < 1024 * 1024) return Math.max(1, Math.round(value / 1024)) + " KB";
    if (value < 1024 * 1024 * 1024) return (value / (1024 * 1024)).toFixed(1) + " MB";
    return (value / (1024 * 1024 * 1024)).toFixed(2) + " GB";
  }

  function show() {
    if (!session) return;
    panel.replaceChildren();

    const header = el("header", undefined, "contact99-head");
    header.append(el("h2", "Contact"), button("Close", close));
    panel.append(header, el("p",
      session.admin ? "Manage private player reports." : "Only you and Belde can view your reports.",
      "contact99-muted"));

    const nav = el("div", undefined, "contact99-nav");
    nav.append(
      button(session.admin ? "Reports" : "My reports", () => { tab = "list"; selected = null; show(); }),
      button("Report a bug", () => { tab = "new"; reportCategory = "Bug report"; selected = null; show(); }),
      button("General feedback", () => { tab = "new"; reportCategory = "General feedback"; selected = null; show(); })
    );
    panel.append(nav);

    const notice = el("p", "", "contact99-notice");
    notice.setAttribute("role", "status");
    panel.append(notice);

    const reportError = error => {
      notice.textContent = error && (error.code === "PERMISSION_DENIED" || error.code === "permission-denied")
        ? "Report access denied. Deploy the updated Firebase database rules."
        : String(error && (error.message || error));
    };

    if (tab === "new") {
      const form = el("form");
      const category = el("select");
      const title = el("input");
      const device = el("select");
      const body = el("textarea");
      for (const value of ["Bug report", "General feedback"]) {
        const option = el("option", value);
        option.value = value;
        category.append(option);
      }
      category.value = reportCategory;
      category.onchange = () => {
        reportCategory = category.value;
        submit.textContent = reportCategory === "Bug report" ? "Send bug report" : "Send feedback";
        title.placeholder = reportCategory === "Bug report" ? "Short description of the bug" : "Short feedback title";
        body.placeholder = reportCategory === "Bug report"
          ? "What happened? Steps to reproduce it. What did you expect, and what happened instead?"
          : "Share your feedback or suggestion.";
      };
      title.required = true;
      title.maxLength = 120;
      title.placeholder = reportCategory === "Bug report" ? "Short description of the bug" : "Short feedback title";
      device.required = true;
      const blank = el("option", "Choose a device");
      blank.value = "";
      device.append(blank);
      for (const value of DEVICES) {
        const option = el("option", value);
        option.value = value;
        device.append(option);
      }
      body.required = true;
      body.maxLength = 4000;
      body.rows = 7;
      body.placeholder = reportCategory === "Bug report"
        ? "What happened? Steps to reproduce it. What did you expect, and what happened instead?"
        : "Share your feedback or suggestion.";

      const files = fileInput();
      const progress = el("p", "", "contact99-upload-status");
      const submit = el("button", reportCategory === "Bug report" ? "Send bug report" : "Send feedback");
      submit.type = "submit";

      form.append(
        label("Report type", category),
        label("Title", title),
        label("Which device are you using?", device),
        label(reportCategory === "Bug report" ? "Steps to reproduce / what happened" : "Your feedback", body),
        label("Images or videos (up to 8 files, 1 GB each)", files),
        progress,
        submit
      );
      panel.append(form);

      form.onsubmit = async event => {
        event.preventDefault();
        const me = session;
        const generation = epoch;
        const titleText = title.value.trim();
        const bodyText = body.value.trim();
        const chosenFiles = Array.from(files.files || []);
        if (!me || !titleText || !bodyText || !DEVICES.includes(device.value)) return;
        try { validateFiles(chosenFiles); } catch (error) { reportError(error); return; }

        submit.disabled = true;
        let uploaded = [];
        try {
          const reportRef = push(ref(db, "arenaReports/" + me.uid));
          uploaded = await uploadFiles(chosenFiles, me.uid, reportRef.key, "report", progress, me.uid);
          await update(reportRef, {
            details: {
              title: titleText,
              category: category.value,
              device: device.value,
              body: bodyText,
              username: me.username,
              createdAt: serverTimestamp(),
              attachments: attachmentMap(uploaded)
            },
            status: "Open"
          });
          if (generation !== epoch) return;
          selected = { owner: me.uid, id: reportRef.key };
          tab = "detail";
          show();
        } catch (error) {
          await deleteUploaded(uploaded);
          if (generation === epoch) reportError(error);
        } finally {
          submit.disabled = false;
        }
      };
      return;
    }

    if (tab === "detail" && selected) {
      const report = rows.find(item => item.owner === selected.owner && item.id === selected.id);
      panel.append(button("← Back to reports", () => { selected = null; tab = "list"; show(); }));
      if (!report) {
        panel.append(el("p", "Loading report…"));
        return;
      }

      panel.append(
        el("h3", report.details.title),
        el("p",
          (report.details.category || "Report") + " · " + report.details.username + " · " +
          (report.details.device || "Not specified") + " · " + (report.status || "Open"),
          "contact99-muted"),
        el("p", report.details.body, "contact99-body")
      );
      renderAttachments(panel, report.details.attachments);

      const controls = el("div", undefined, "contact99-nav");
      if (session.admin) {
        const resolveButton = button(report.status === "Resolved" ? "Reopen report" : "Resolve report", async () => {
          resolveButton.disabled = true;
          try {
            await update(ref(db, "arenaReports/" + report.owner + "/" + report.id), {
              status: report.status === "Resolved" ? "Open" : "Resolved"
            });
          } catch (error) {
            reportError(error);
          } finally {
            resolveButton.disabled = false;
          }
        });
        controls.append(resolveButton);
      }
      panel.append(controls, el("h3", "Private conversation"));

      const messages = el("div", undefined, "contact99-messages");
      for (const message of Object.values(report.messages || {}).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))) {
        const card = el("div", undefined, "contact99-message");
        card.append(el("strong", message.author === report.owner ? report.details.username : "Belde"));
        if (message.text) card.append(el("p", message.text));
        renderAttachments(card, message.attachments);
        messages.append(card);
      }
      if (!messages.children.length) messages.append(el("p", "No replies yet.", "contact99-muted"));
      panel.append(messages);

      const form = el("form");
      const reply = el("textarea");
      const files = fileInput();
      const progress = el("p", "", "contact99-upload-status");
      const send = el("button", "Send reply");
      reply.maxLength = 2000;
      reply.placeholder = "Private reply…";
      reply.rows = 3;
      send.type = "submit";
      form.append(reply, label("Add images or videos (up to 8 files, 1 GB each)", files), progress, send);
      panel.append(form);

      form.onsubmit = async event => {
        event.preventDefault();
        const me = session;
        const text = reply.value.trim();
        const chosenFiles = Array.from(files.files || []);
        if (!me || (!text && !chosenFiles.length)) return;
        try { validateFiles(chosenFiles); } catch (error) { reportError(error); return; }

        send.disabled = true;
        let uploaded = [];
        try {
          const messageRef = push(ref(db, "arenaReports/" + report.owner + "/" + report.id + "/messages"));
          uploaded = await uploadFiles(chosenFiles, report.owner, report.id, "messages/" + messageRef.key, progress, me.uid);
          await update(messageRef, {
            author: me.uid,
            text,
            createdAt: serverTimestamp(),
            attachments: attachmentMap(uploaded)
          });
          const current = panel.querySelector("textarea");
          if (current) current.value = "";
          reply.value = "";
        } catch (error) {
          await deleteUploaded(uploaded);
          reportError(error);
        } finally {
          send.disabled = false;
        }
      };
      return;
    }

    const list = el("div", undefined, "contact99-list");
    const renderList = () => {
      list.replaceChildren();
      const filtered = rows.filter(report =>
        !session.admin ||
        ((filter === "All" || report.status === filter) &&
          report.details.username.toLowerCase().includes(search.toLowerCase()))
      );
      for (const report of filtered) {
        const item = button("", () => {
          selected = { owner: report.owner, id: report.id };
          tab = "detail";
          show();
        });
        item.className = "contact99-report";
        const attachmentCount = Object.keys(report.details.attachments || {}).length;
        item.append(
          el("strong", report.details.title),
          el("span", report.details.username + " · " + (report.details.device || "Not specified")),
          el("small",
            (report.details.category || "Report") + " · " + (report.status || "Open") +
            (attachmentCount ? " · " + attachmentCount + " attachment(s)" : ""),
            report.status === "Resolved" ? "resolved" : "open")
        );
        list.append(item);
      }
      if (!list.children.length) list.append(el("p", "No reports found.", "contact99-muted"));
    };

    if (session.admin) {
      const input = el("input");
      input.placeholder = "Search username";
      input.value = search;
      input.oninput = () => { search = input.value; renderList(); };
      const select = el("select");
      for (const state of ["All", "Open", "Resolved"]) {
        const option = el("option", state);
        option.value = state;
        select.append(option);
      }
      select.value = filter;
      select.onchange = () => { filter = select.value; renderList(); };
      panel.append(input, select);
    }
    panel.append(list);
    renderList();
  }

  function open() {
    close();
    session = identity();
    if (!session) return;
    tab = "list";
    filter = "All";
    search = "";
    reportCategory = "Bug report";
    const generation = epoch;
    panel.showModal();
    show();
    stop = onValue(
      ref(db, session.admin ? "arenaReports" : "arenaReports/" + session.uid),
      snapshot => {
        if (generation !== epoch || !session) return;
        rows = flattenReports(snapshot.val(), session.admin, session.uid);
        if (tab !== "new") {
          const reply = tab === "detail" ? panel.querySelector("textarea")?.value : null;
          show();
          if (reply != null) {
            const area = panel.querySelector("textarea");
            if (area) area.value = reply;
          }
        }
      },
      error => {
        if (generation === epoch) {
          const notice = panel.querySelector(".contact99-notice");
          if (notice) notice.textContent = "Cannot load reports: " + (error.message || error);
        }
      }
    );
  }

  return { open, close };
}
