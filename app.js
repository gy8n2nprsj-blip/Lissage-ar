const WILAYAS = [
"Adrar","Chlef","Laghouat","Oum El Bouaghi","Batna","Béjaïa","Biskra","Béchar","Blida","Bouira",
"Tamanrasset","Tébessa","Tlemcen","Tiaret","Tizi Ouzou","Alger","Djelfa","Jijel","Sétif","Saïda",
"Skikda","Sidi Bel Abbès","Annaba","Guelma","Constantine","Médéa","Mostaganem","M'Sila","Mascara",
"Ouargla","Oran","El Bayadh","Illizi","Bordj Bou Arréridj","Boumerdès","El Tarf","Tindouf","Tissemsilt",
"El Oued","Khenchela","Souk Ahras","Tipaza","Mila","Aïn Defla","Naâma","Aïn Témouchent","Ghardaïa",
"Relizane","Timimoun","Bordj Badji Mokhtar","Ouled Djellal","Béni Abbès","In Salah","In Guezzam",
"Touggourt","Djanet","El M'Ghair","El Meniaa"
];

const select = document.querySelector("#wilaya");
WILAYAS.forEach(name => {
  const option = document.createElement("option");
  option.value = name;
  option.textContent = name;
  select.appendChild(option);
});

const dateInput = document.querySelector("#preferredDate");
const localToday = new Date();
dateInput.min = new Date(localToday.getTime() - localToday.getTimezoneOffset() * 60000).toISOString().slice(0,10);
document.querySelector("#year").textContent = new Date().getFullYear();

const menuToggle = document.querySelector(".menu-toggle");
const nav = document.querySelector(".nav-links");
menuToggle.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(open));
});
nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
  nav.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
}));

fetch("/api/config").then(r => r.json()).then(config => {
  const instagram = document.querySelector("#instagram-link");
  if (config.instagram) instagram.href = config.instagram;
}).catch(() => {});

const form = document.querySelector("#booking-form");
const message = document.querySelector("#form-message");
const submitButton = form.querySelector("button[type=submit]");
const normalizePhone = value => value.replace(/[\s().-]/g, "");
function showMessage(text, type) {
  message.textContent = text;
  message.className = `form-message ${type}`;
}
form.addEventListener("submit", async event => {
  event.preventDefault();
  message.className = "form-message";
  const fullName = form.fullName.value.trim().replace(/\s+/g, " ");
  let phone = normalizePhone(form.phone.value);
  const wilaya = form.wilaya.value;
  const preferredDate = form.preferredDate.value;
  if (!form.consent.checked) return showMessage("Veuillez accepter d'être contacté(e) pour confirmer votre demande.", "error");
  if (fullName.length < 2) return showMessage("Veuillez saisir votre nom complet.", "error");
  // Convert a locally entered 0XXXXXXXXX number to +213XXXXXXXXX for consistent storage.
  if (/^0[5-7]\d{8}$/.test(phone)) phone = `+213${phone.slice(1)}`;
  if (!/^\+213[5-7]\d{8}$/.test(phone)) return showMessage("Entrez un numéro mobile algérien valide (05, 06 ou 07).", "error");
  if (!WILAYAS.includes(wilaya)) return showMessage("Veuillez sélectionner votre wilaya.", "error");

  submitButton.disabled = true;
  submitButton.querySelector("span").textContent = "Envoi en cours…";
  try {
    const response = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, phone, wilaya, preferredDate })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Une erreur est survenue.");
    form.reset();
    showMessage(`Merci ! Votre demande n°${result.bookingId} est enregistrée. Nous vous contacterons pour confirmer votre rendez-vous.`, "success");
  } catch (error) {
    showMessage(error.message || "Impossible d'envoyer votre demande. Réessayez.", "error");
  } finally {
    submitButton.disabled = false;
    submitButton.querySelector("span").textContent = "Confirmer ma demande";
  }
});
