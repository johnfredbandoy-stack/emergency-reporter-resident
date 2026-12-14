// Resident portal: residents authenticate with email/password or Google.
 // Supabase RLS ties each report to the signed-in Auth user.
const SUPABASE_URL = "https://npddrjcnhqkosuzfxtam.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_iMjOBcjaKT_WOAwbNGCRLA_PAy2S3n2";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

const $ = (id) => document.getElementById(id);

const authPage = $("authPage");
const authForm = $("residentAuthForm");
let authMode = "login";
let residentSession = null;

function showAuthMessage(message, isError = true) {
  const node = $("authMessage");
  if (node) {
    node.textContent = message;
    node.dataset.state = isError ? "error" : "success";
  }
}

function showAuthenticatedPortal(session) {
  residentSession = session;
  authPage.hidden = true;
  $("homePage").hidden = false;
  const email = session.user.email || "Resident";
  $("residentName").textContent = email;
  // Reports are loaded only when the resident opens the Recent Reports panel.
}

function showSignedOutPortal() {
  residentSession = null;
  const reportsList = $("myReportsList");
  const reportsMessage = $("myReportsMessage");
  const reportsCount = $("myReportsCount");
  if (reportsList) reportsList.replaceChildren();
  if (reportsMessage) reportsMessage.textContent = "Sign in to view your reports.";
  if (reportsCount) reportsCount.textContent = "Your submitted reports";
  $("homePage").hidden = true;
  authPage.hidden = false;
}

$("toggleAuthModeBtn").addEventListener("click", () => {
  authMode = authMode === "login" ? "signup" : "login";
  $("authSubmitBtn").textContent = authMode === "login" ? "Login" : "Create Account";
  $("authPassword").autocomplete = authMode === "login" ? "current-password" : "new-password";
  $("toggleAuthModeBtn").textContent = authMode === "login" ? "Create an account" : "Already have an account? Login";
  showAuthMessage("", false);
});

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("authSubmitBtn");
  const email = $("authEmail").value.trim().toLowerCase();
  const password = $("authPassword").value;
  button.disabled = true;
  button.textContent = authMode === "login" ? "Signing in..." : "Creating account...";
  showAuthMessage("");
  try {
    if (authMode === "signup") {
      const { data, error } = await supabaseClient.auth.signUp({
        email, password,
        options: { emailRedirectTo: window.location.origin + window.location.pathname }
      });
      if (error) throw error;
      if (data.session) {
        showAuthenticatedPortal(data.session);
      } else {
        showAuthMessage("Account created. Check your email and confirm your address, then return here to log in.", false);
      }
    } else {
      const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
      if (error) throw error;
      showAuthenticatedPortal(data.session);
    }
  } catch (error) {
    showAuthMessage(error.message || "Unable to authenticate. Please try again.");
  } finally {
    button.disabled = false;
    button.textContent = authMode === "login" ? "Login" : "Create Account";
  }
});

$("googleSignInBtn").addEventListener("click", async () => {
  showAuthMessage("");
  const { error } = await supabaseClient.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: window.location.origin + window.location.pathname }
  });
  if (error) showAuthMessage(error.message || "Google sign-in could not start.");
});

$("forgotPasswordBtn").addEventListener("click", async () => {
  const email = $("authEmail").value.trim().toLowerCase();
  if (!email) {
    showAuthMessage("Enter your email address first, then choose Forgot password.");
    $("authEmail").focus();
    return;
  }
  const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + window.location.pathname
  });
  showAuthMessage(error ? error.message : "If an account exists for that email, a password-reset link has been sent.", !error);
});

$("residentLogoutBtn").addEventListener("click", async () => {
  const { error } = await supabaseClient.auth.signOut();
  if (error) {
    alert("Unable to sign out: " + error.message);
    return;
  }
  reportForm.reset();
  showSignedOutPortal();
});

supabaseClient.auth.onAuthStateChange((_event, session) => {
  if (session) showAuthenticatedPortal(session);
  else showSignedOutPortal();
});

(async () => {
  const { data, error } = await supabaseClient.auth.getSession();
  if (error) showAuthMessage(error.message);
  if (data?.session) showAuthenticatedPortal(data.session);
  else showSignedOutPortal();
})();
const homePage = $("homePage");
const homeContent = $("homeContent"), welcomeSection = homePage.querySelector(".resident-welcome");
const reportFormSection = $("reportForm"), reportForm = $("floodReportForm");
const category = $("reportType"), injuryQuestion = $("injuryQuestion");
const ambulanceQuestion = $("ambulanceQuestion"), injured = $("isInjured"), ambulance = $("ambulanceNeeded");

// Keep contact numbers numeric and limit them to 11 digits, including pasted input.
const contactNumberInput = $("contactNumber");
contactNumberInput.addEventListener("input", () => {
  contactNumberInput.value = contactNumberInput.value.replace(/\D/g, "").slice(0, 11);
});

// Suggestions for Question 4. The input remains free-text, so residents
// can choose a suggestion or enter a description that is not listed.
const specificReportOptions = {
  "Flood Report": [
    "Street Flooding",
    "House Flooding",
    "Rising Water Level",
    "Deep Floodwater",
    "Flash Flood",
    "Residents Trapped by Flood",
    "Floodwater Entering Houses",
    "Road Completely Submerged",
    "Flooding Near Schools",
    "Flooding Near Public Facilities",
    "Floodwater Blocking Road Access",
    "Sudden Water Level Increase",
    "Floodwater Receding",
    "Other Flood-Related Emergency"
  ],
  "Drainage": [
    "Clogged Drainage",
    "Blocked Canal",
    "Overflowing Drainage",
    "Damaged Drainage System",
    "Broken Drainage Cover",
    "Water Not Draining",
    "Garbage Blocking Drainage",
    "Mud and Soil Blocking Drainage",
    "Drainage Water Backflow",
    "Sewage Overflow",
    "Unpleasant Drainage Odor",
    "Drainage Collapse",
    "Illegal Drainage Connection",
    "Other Drainage Problems"
  ],
  "Medical Emergency": [
    "Sudden Illness",
    "Difficulty Breathing",
    "Chest Pain",
    "Fainting or Loss of Consciousness",
    "Severe Allergic Reaction",
    "High Fever",
    "Seizure",
    "Severe Bleeding",
    "Serious Injury",
    "Fracture or Broken Bone",
    "Poisoning Incident",
    "Pregnancy-Related Emergency",
    "Elderly Medical Emergency",
    "Child Medical Emergency",
    "Other Medical Emergency"
  ],
  "Ambulance Request": [
    "Emergency Patient Transport",
    "Hospital Transfer",
    "Accident Victim Transport",
    "Emergency Medical Assistance",
    "Elderly Patient Transport",
    "Pregnant Patient Transport",
    "Patient with Difficulty Breathing",
    "Unconscious Patient Assistance",
    "Critical Patient Transport",
    "Wheelchair or Mobility Assistance",
    "Other Ambulance Request"
  ],
  "Fire Emergency": [
    "Residential Fire",
    "Commercial Building Fire",
    "Electrical Fire",
    "Kitchen Fire",
    "Grass or Forest Fire",
    "Vehicle Fire",
    "Burning Garbage",
    "Gas Leak",
    "Smoke or Burning Smell",
    "Fire Hazard",
    "Explosive or Flammable Material Incident",
    "Fire Spreading to Nearby Houses",
    "Fallen Electrical Wire Causing Fire Risk",
    "Other Fire-Related Emergency"
  ],
  "Electrical Emergency": [
    "Fallen Electrical Wire",
    "Exposed Electrical Wires",
    "Electrical Short Circuit",
    "Sparking Electrical Outlet",
    "Burning Electrical Panel",
    "Damaged Power Line",
    "Broken Electrical Pole",
    "Electrical Fire",
    "Power Line Hanging Low",
    "Electric Shock Incident",
    "Damaged Streetlight Wiring",
    "Transformer Problem",
    "Power Outage",
    "Electrical Hazard in Residential Area",
    "Other Electrical Emergency"
  ],
  "Violence and Public Safety": [
    "Violence and Assault",
    "Domestic Violence",
    "Child and Elder Abuse",
    "Fighting and Physical Altercation",
    "Harassment and Bullying",
    "Threats and Intimidation",
    "Robbery and Theft",
    "Public Disturbance",
    "Other Safety Concerns"
  ],
  "Road Accident": [
    "Motorcycle Accident",
    "Car Accident",
    "Multiple Vehicle Collision",
    "Pedestrian Accident",
    "Bicycle Accident",
    "Vehicle Collision with Property",
    "Hit-and-Run Incident",
    "Vehicle Overturning",
    "Road Accident with Injuries",
    "Road Accident with Fatality Report",
    "Vehicle Blocking the Road",
    "Road Accident Causing Traffic",
    "Public Transportation Accident",
    "Road Accident Involving Children",
    "Other Road Accident"
  ]
};

function updateSpecificReportSuggestions() {
  const specificSelect = $("specificReport");
  if (!specificSelect) return;

  // Reset the selection whenever the category changes so an option
  // from a different category cannot accidentally remain selected.
  specificSelect.replaceChildren();
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = category.value
    ? "Select a specific report"
    : "Select a category first";
  placeholder.disabled = true;
  placeholder.selected = true;
  specificSelect.append(placeholder);

  const suggestions = specificReportOptions[category.value] ||
    (category.value === "Other" ? ["Other"] : []);

  suggestions.forEach((suggestion) => {
    const option = document.createElement("option");
    option.value = suggestion;
    option.textContent = suggestion;
    specificSelect.append(option);
  });

  specificSelect.disabled = !category.value;
}

function showHome() {
  homePage.hidden = false;
  homeContent.hidden = false; welcomeSection.hidden = false;
  reportFormSection.hidden = true;
  $("residentName").textContent = "Resident";
}
function showReportForm() {
  homeContent.hidden = true; welcomeSection.hidden = true;
  reportFormSection.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

$("reportFloodBtn").addEventListener("click", () => {
  showReportForm();
});
$("cancelReportBtn").addEventListener("click", () => {
  reportForm.reset(); updateConditionalQuestions(); updateSpecificReportSuggestions();
  reportFormSection.hidden = true; homeContent.hidden = false; welcomeSection.hidden = false;
});
category.addEventListener("change", () => { updateConditionalQuestions(); updateSpecificReportSuggestions(); });

function updateConditionalQuestions() {
  const value = category.value;
  const isAmbulanceRequest = value === "Ambulance Request";
  const isDrainage = value === "Drainage";
  injuryQuestion.hidden = isAmbulanceRequest || isDrainage;
  ambulanceQuestion.hidden = isAmbulanceRequest || isDrainage;
  injured.required = !isAmbulanceRequest && !isDrainage;
  ambulance.required = !isAmbulanceRequest && !isDrainage;
  if (isAmbulanceRequest) {
    injured.value = "";
    ambulance.value = "Yes";
  } else if (isDrainage) {
    injured.value = "";
    ambulance.value = "";
  } else {
    ambulance.value = "";
    injured.value = "";
  }
}

// Display only reports owned by the currently signed-in resident.
function addReportText(parent, tag, label, value) {
  const line = document.createElement(tag);
  const strong = document.createElement("strong");
  strong.textContent = label;
  line.append(strong, document.createTextNode(" " + (value ?? "Not provided")));
  parent.append(line);
}

function formatReportDate(value) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
}

async function loadResidentReports(userId) {
  const list = $("myReportsList");
  const message = $("myReportsMessage");
  const count = $("myReportsCount");
  if (!list || !message || !count || !userId) return;

  list.replaceChildren();
  message.textContent = "Loading your reports...";
  count.textContent = "Loading...";

  try {
    // The user_id filter and Supabase RLS both restrict results to this resident.
    let result = await supabaseClient
      .from("reports")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    // Some existing reports tables may not have created_at; still load safely.
    if (result.error && (result.error.code === "42703" || /created_at.*does not exist/i.test(result.error.message || ""))) {
      result = await supabaseClient.from("reports").select("*").eq("user_id", userId);
    }
    if (result.error) throw result.error;

    const reports = result.data || [];
    count.textContent = `${reports.length} report${reports.length === 1 ? "" : "s"} submitted`;
    if (!reports.length) {
      message.textContent = "You haven't submitted any reports yet.";
      return;
    }

    message.textContent = "Here are the reports linked to your account.";
    reports.forEach((report) => {
      const card = document.createElement("article");
      card.className = "report-card";

      const heading = document.createElement("h3");
      heading.textContent = report.report_type || report.issue_type || "Emergency report";
      card.append(heading);

      const status = document.createElement("span");
      status.className = "report-status";
      status.textContent = report.status || "Status unavailable";
      card.append(status);

      const dateValue = report.created_at || report.submitted_at || report.date_submitted;
      addReportText(card, "p", "Date:", formatReportDate(dateValue));
      addReportText(card, "p", "Location:", report.location);

      const details = document.createElement("details");
      const summary = document.createElement("summary");
      summary.textContent = "View report details";
      details.append(summary);
      addReportText(details, "p", "Category:", report.report_type);
      addReportText(details, "p", "Specific report:", report.issue_type);
      addReportText(details, "p", "Description:", report.description);
      if (report.is_injured) addReportText(details, "p", "Anyone injured:", report.is_injured);
      if (report.ambulance_needed) addReportText(details, "p", "Ambulance needed:", report.ambulance_needed);
      if (report.photo_url) {
        const photoLink = document.createElement("a");
        photoLink.href = report.photo_url;
        photoLink.target = "_blank";
        photoLink.rel = "noopener noreferrer";
        photoLink.textContent = "View attached photo";
        details.append(photoLink);
      }
      card.append(details);
      list.append(card);
    });
  } catch (error) {
    console.error("Load resident reports:", error);
    count.textContent = "Reports unavailable";
    message.textContent = "Unable to load your reports: " + (error.message || "Please try again.") + " Check the resident SELECT policy in Supabase.";
  }
}

const recentReportsPanel = $("recentReportsPanel");
const toggleRecentReportsBtn = $("toggleRecentReportsBtn");

toggleRecentReportsBtn.addEventListener("click", async () => {
  const willOpen = recentReportsPanel.hidden;
  recentReportsPanel.hidden = !willOpen;
  toggleRecentReportsBtn.setAttribute("aria-expanded", String(willOpen));
  toggleRecentReportsBtn.textContent = willOpen ? "Hide Recent Reports" : "View Recent Reports";

  if (willOpen) {
    const { data, error } = await supabaseClient.auth.getUser();
    if (error || !data.user) {
      $("myReportsMessage").textContent = "Please sign in to view your reports.";
      return;
    }
    await loadResidentReports(data.user.id);
  }
});

$("refreshReportsBtn").addEventListener("click", async () => {
  const { data, error } = await supabaseClient.auth.getUser();
  if (error || !data.user) {
    $("myReportsMessage").textContent = "Please sign in to view your reports.";
    return;
  }
  await loadResidentReports(data.user.id);
});

reportForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("submitReportBtn"), message = $("formMessage");
  button.disabled = true; button.textContent = "Submitting..."; message.textContent = "";
  try {
    const { data: authData, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !authData.user) throw new Error("Please sign in before submitting a report.");
    const reporterName = $("reporterName").value.trim();
    const contactNumber = $("contactNumber").value.trim();
    const reportType = category.value;
    const specificReport = $("specificReport").value.trim();
    const location = $("reportLocation").value.trim();
    const description = $("reportDescription").value.trim();
    const isAmbulanceRequest = reportType === "Ambulance Request";
    const isDrainage = reportType === "Drainage";
    const isInjured = isAmbulanceRequest || isDrainage ? null : injured.value;
    const ambulanceNeeded = isAmbulanceRequest ? "Yes" : isDrainage ? null : ambulance.value;
    if (!reporterName || !contactNumber || !reportType || !specificReport || !location || !description)
      throw new Error("Please complete all required fields.");
    if (!/^\d{1,11}$/.test(contactNumber))
      throw new Error("Contact number must contain numbers only and be no longer than 11 digits.");
    if (!isAmbulanceRequest && !isDrainage && (!isInjured || !ambulanceNeeded))
      throw new Error("Please answer the injury and ambulance questions.");

    let photoUrl = null;
    const photo = $("proofImage").files[0];
    if (photo) {
      if (!photo.type.startsWith("image/")) throw new Error("Please select an image file.");
      if (photo.size > 5 * 1024 * 1024) throw new Error("Photo must be 5 MB or smaller.");
      const safeName = photo.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `residents/${crypto.randomUUID()}_${Date.now()}_${safeName}`;
      const { data: upload, error: uploadError } = await supabaseClient.storage.from("report-photos").upload(path, photo);
      if (uploadError) throw new Error("Photo upload failed: " + uploadError.message + ". Check that the report-photos bucket and its upload policy are set up in Supabase.");
      photoUrl = supabaseClient.storage.from("report-photos").getPublicUrl(upload.path).data.publicUrl;
    }

    const { error } = await supabaseClient.from("reports").insert({
      user_id: authData.user.id,
      reporter_name: reporterName,
      contact_number: contactNumber,
      report_type: reportType,
      issue_type: specificReport,
      location,
      description,
      is_injured: isInjured,
      ambulance_needed: ambulanceNeeded,
      photo_url: photoUrl,
      status: "New"
    });
    if (error) {
      if (error.code === "23502") throw new Error("A required database field is missing. Please run the resident SQL setup file in Supabase.");
      if (error.code === "42703" || /column .* does not exist/i.test(error.message || "")) throw new Error("The reports table is missing a required column. Please run SUPABASE_RESIDENT_EMERGENCY_FIELDS.sql in Supabase.");
      if (error.code === "42501" || /row-level security|permission denied/i.test(error.message || "")) throw new Error("Supabase blocked this submission. Check the resident INSERT policy for public.reports.");
      throw error;
    }
    alert("Your emergency report has been submitted successfully.");
    if (!recentReportsPanel.hidden) await loadResidentReports(authData.user.id);
    reportForm.reset(); updateConditionalQuestions(); updateSpecificReportSuggestions(); message.textContent = "";
    reportFormSection.hidden = true; homeContent.hidden = false; welcomeSection.hidden = false;
  } catch (error) {
    console.error("Report submission:", error);
    message.textContent = "Unable to submit report: " + error.message;
    alert("Unable to submit report: " + error.message);
  } finally { button.disabled = false; button.textContent = "Submit Report"; }
});

updateConditionalQuestions();
updateSpecificReportSuggestions();
showHome();
