"use strict";
const draftForm = document.getElementById("draft-form");
const draftText = document.getElementById("draft-text");
const draftResult = document.getElementById("draft-result");
const kind = document.getElementById("draft-kind");
const draftKey = "draft";
const params = new URLSearchParams(location.search);
const material = params.get("material");
const context = document.getElementById("draft-context");
let contextPath = "";

if (window.raqqaMaterials.includes(material)) {
  contextPath = material;
  const returnLink = document.createElement("a");
  returnLink.href = material;
  returnLink.textContent = "ارجع إلى المادّة";
  context.append(returnLink);
  context.hidden = false;
  draftForm.elements.title.value = (params.get("title") ?? "").slice(0,240);
}

function showFields() {
  const correcting = kind.selectedIndex === 0;
  const describing = [3,4].includes(kind.selectedIndex);
  document.getElementById("correction-fields").hidden = !correcting;
  document.getElementById("description-fields").hidden = !describing;
  document.getElementById("draft-body-label").textContent = correcting ? "التصحيح المقترح وسببه" : "نصّ المساهمة";
}
kind.addEventListener("change",showFields);
showFields();

function showDraft(value) {
  draftResult.hidden = false;
  draftText.value = value;
}
const held = archiveRead(draftKey, "");
if (typeof held === "string" && held) {
  showDraft(held);
  archiveNotice("عُرض نصّ المسوّدة المحفوظة على هذا الجهاز.");
}

function generateDraft() {
  if (!draftForm.reportValidity()) return;
  const fields = new FormData(draftForm);
  const lines = [
    "أرشيف الرقة · مسوّدة مساهمة",
    "الإصدار " + draftForm.dataset.edition,
    "الغرض " + fields.get("kind"),
    "العنوان " + fields.get("title").trim()
  ];
  if (contextPath) lines.push("المادّة " + new URL(contextPath,location.href).href);
  if (kind.selectedIndex === 0 && fields.get("old").trim()) lines.push("العبارة الواردة " + fields.get("old").trim());
  lines.push("",fields.get("body").trim(),"");
  if (fields.get("locator").trim()) lines.push("موضع الشاهد " + fields.get("locator").trim());
  if (fields.get("reference").trim()) lines.push("الرابط " + fields.get("reference").trim());
  if ([3,4].includes(kind.selectedIndex)) {
    if (fields.get("details").trim()) lines.push("المكان والتاريخ والنسبة " + fields.get("details").trim());
    if (fields.get("rights").trim()) lines.push("حقّ العرض " + fields.get("rights").trim());
  }
  const permissions = fields.getAll("permission");
  if (permissions.length) lines.push("أوجه الإذن المقترحة " + permissions.join("، "));
  showDraft(lines.join("\n"));
  draftText.focus();
}
draftForm.addEventListener("submit", event => {
  event.preventDefault();
  generateDraft();
});
document.getElementById("draft-render").addEventListener("click",generateDraft);
document.getElementById("draft-copy").addEventListener("click",() => archiveCopy(draftText.value));
document.getElementById("draft-store").addEventListener("click",() => {
  if (archiveWrite(draftKey,draftText.value)) archiveNotice("حُفظت المسوّدة على هذا الجهاز.");
  else archiveNotice("تعذّر الحفظ. يمكنك تنزيل الملفّ النصّي.");
});
document.getElementById("draft-clear").addEventListener("click",() => {
  draftForm.reset();
  draftText.value = "";
  draftResult.hidden = true;
  showFields();
  const removed = archiveWrite(draftKey,null);
  archiveNotice(removed ? "مُحيت المسوّدة من هذه الصفحة ومن الحفظ المحليّ." : "مُحي النصّ المعروض وتعذّر الوصول إلى التخزين.");
});
document.getElementById("draft-download").addEventListener("click",() => {
  const url = URL.createObjectURL(new Blob([draftText.value],{type:"text/plain;charset=utf-8"}));
  const a = document.createElement("a");
  a.href = url;
  a.download = "مسوّدة-أرشيف-الرقة.txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url),3000);
});
let printedDraft;
window.addEventListener("beforeprint",() => {
  if (draftResult.hidden || printedDraft) return;
  printedDraft = document.createElement("pre");
  printedDraft.id = "draft-print";
  printedDraft.textContent = draftText.value;
  draftText.after(printedDraft);
});
window.addEventListener("afterprint",() => {
  printedDraft?.remove();
  printedDraft = undefined;
});

