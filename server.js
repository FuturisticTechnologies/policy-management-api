const express=require("express"),cors=require("cors"),fs=require("fs"),path=require("path");
const app=express(),PORT=process.env.PORT||10000,FILE=path.join(__dirname,"data.json");
let db=JSON.parse(fs.readFileSync(FILE,"utf8"));
app.use(cors({origin:"*",methods:["GET","POST","PUT","PATCH","DELETE","OPTIONS"],allowedHeaders:["*"]}));
app.use(express.json({limit:"2mb"}));
const num=v=>Number.isFinite(Number(v))?Number(v):null;
const policy=id=>db.policies.find(x=>x.id===num(id)||x.policyId===num(id));
const benefit=id=>db.benefits.find(x=>x.id===num(id)||x.benefitId===num(id));
const save=()=>fs.writeFileSync(FILE,JSON.stringify(db,null,2));
app.get("/",(q,s)=>s.json({service:"Aires-like Policy API",status:"UP",version:"1.0.0",documentation:"/api"}));
app.get("/health",(q,s)=>s.json({status:"UP",service:"aires-policy-api"}));
app.get("/api",(q,s)=>s.json({endpoints:["GET /policies","GET /policies/:id","GET /policies/:id/benefits","GET /benefits","GET /benefits/:id","GET /benefits/group-benefits-list","GET /benefits/:id/pre-acceptance","GET /benefits/:id/us-rental-assistance-benefits","GET /benefit/:id/menus","GET /companies","GET /menus","POST /save-policy","POST /clone-policy/from/:from/to/:to","DELETE /delete-policy/:id"]}));
// ===== Routes added to match the ACTUAL Angular app's expected shapes =====
// These must be registered before the generic '/policies/:id' route below,
// since Express would otherwise treat "benefits" as an :id value.

// Maps this dataset's generic benefit "type" field to the exact benefitCode
// values the Angular app's NavigationService.navigationOrder expects.
const TYPE_TO_BENEFIT_CODE = {
  HOUSING: ["TEMPLIVING", "Temporary Living"],
  MOVING: ["HHG", "Household Goods"],
  RENTAL: ["USRENTASSIST", "US Rental Assistance"],
  RELOCATION: ["DESTSERVICE", "Destination Services"],
  TRAVEL: ["FINALMOVE", "Final Move"],
  TAX: ["ONETIMEPMT", "One-Time Payments/Reimbursements"],
  IMMIGRATION: ["IMMIGRATION", "Immigration"],
  TRAINING: ["LANGTRAIN", "Language Training"]
};

// Valid codes from the Angular app's own dropdown data files — used to give
// each policy real, varied (not hardcoded-identical) values.
const EMPLOYEE_TYPES = ["CURREMP", "NEWHIRE", "BOTHEQUL", "BOTHDIFF"];
const EMPLOYEE_TYPE_LABELS = { CURREMP: "Current Employee", NEWHIRE: "New Hire", BOTHEQUL: "Both - all benefits are equal", BOTHDIFF: "Both - benefits differ by type" };
const HOMEOWNER_TYPES = ["HOMEOWNR", "RENTER", "BOTHEQUL", "BOTHDIFF"];
const HOMEOWNER_TYPE_LABELS = { HOMEOWNR: "Homeowner", RENTER: "Renter", BOTHEQUL: "Both - all benefits are equal", BOTHDIFF: "Both - benefits differ by type" };

// Deterministic (not random) variation, based on the policy's own id, so the
// same policy always shows the same values across requests.
function employeeTypeFor(p) { return EMPLOYEE_TYPES[p.id % EMPLOYEE_TYPES.length]; }
function homeownerTypeFor(p) { return HOMEOWNER_TYPES[(p.id + 1) % HOMEOWNER_TYPES.length]; }

// Full set of navigable benefit tabs — codes must match NavigationService.navigationOrder
// in the Angular app exactly. Always shown in full (rather than derived strictly from
// each policy's own benefits array) so every policy is equally easy to browse.
const ALL_BENEFIT_TABS = [
  ["PREACCEPTANCE","Pre-Acceptance"], ["IMMIGRATION","Immigration"],
  ["HOUSEHUNTING","House Hunting Trip"], ["ONETIMEPMT","One-Time Payments/Reimbursements"],
  ["ONGOINGPMT","Ongoing Payments/Reimbursements"], ["HHG","Household Goods"],
  ["FINALMOVE","Final Move"], ["DESTSERVICE","Destination Services"],
  ["LANGTRAIN","Language Training"], ["CULTURALTRAIN","Cultural Training"],
  ["HOMELEAVE","Home Leave"], ["HOMESALE","Home Sale"], ["PROPMGMT","Property Management"],
  ["DUPLICATEHOUSING","Duplicate Housing"], ["TEMPLIVING","Temporary Living"],
  ["ASSIGNHOUSING","Assignment Housing"], ["HOMEPURCHASE","Home Purchase"],
  ["USRENTASSIST","US Rental Assistance"], ["COMPENSATION","Compensation"]
].map(([benefitCode, benefitDesc], i) => ({
  benefitCode, benefitDesc, subBenefitInd: false, saveInd: true, subBenefitId: 3000 + i
}));

// Builds this specific policy's sidebar tab list. Currently always returns the
// full set (see ALL_BENEFIT_TABS above) rather than deriving strictly from the
// policy's own benefits array, since most sample policies here only have 1-2
// benefit types and a fuller list is easier to browse.
function benefitMenuFor(p) {
  return ALL_BENEFIT_TABS;
}

// Builds real General Information field values for a specific policy, using
// actual data.json fields where they exist, and clearly-labeled sensible
// defaults only for fields this dataset genuinely doesn't track.
function generalInfoFor(p, benefitId) {
  return {
    // --- from real per-policy data ---
    startDate: p.effectiveDate, endDate: p.expirationDate,
    expnCurrencyCode: p.currency || "USD", bankFeeCurrencyCode: p.currency || "USD",
    employeeTypeCode: employeeTypeFor(p), homeownerTypeCode: homeownerTypeFor(p),
    // --- sensible fixed defaults (not tracked in this dataset) ---
    policyStatus: p.status === "ACTIVE" ? "REVISION" : p.status, policyStatusCode: p.status,
    policyTypeCode: "USDOM", taxTreatment: "Standard", grossupPolicyCode: "Y",
    taxAssistancePolicyCode: "N/A|None", funding: "Client Funded", tracingSet: "TRANSFER",
    costEstimateRequiredInd: "Y", rtrInd: "N", repaymentAgreementInd: "N", noReloPlannerInd: "N",
    farGuidelineApplyInd: "N", lsInternInd: "N", poiInd: "N", expenseOnlyPolicyInd: "N",
    springboardEnabledPolicyInd: "N", assignmentTypes: "LGTM", benefitPackageTypeCode: "BUNDLE",
    cappedPolicyCode: "NO", lumpSumInternPolicy: null, expnMgmtInd: "Y", expnRcptReqInd: "Y",
    expnRcptReqTotalAmt: 5000, expnRcptReqIndvlAmt: 500, bankFeeInd: "Y", bankFeeMaxAmt: 200,
    bankFeeGrossedUpInd: true, bankFeePaidByCode: "AIRES", bankFeeComment: "Standard bank fee coverage",
    exchgLossInd: false, exchgLossMaxAmt: null, exchgLossCurrencyCode: null,
    exchgLossGrossedUpInd: null, exchgLossPaidByCode: null, exchgLossComment: null,
    grossUpInd: true, paidByCode: "AIRES", coreFlexInd: "N", pointBasedFlexInd: "N"
  };
}

// View/Edit Policy Forms screen — the main policy list
app.get("/policies/benefits", (q, s) => {
  const list = db.policies.map(p => ({
    corporationPolicyId: p.id, policyId: p.id, benefitId: (p.benefits && p.benefits[0] ? p.benefits[0].id : p.id),
    policyName: p.name, companyName: p.company ? p.company.name : "",
    companyId: p.companyId, benefitStatusCode: p.status,
    policyType: p.description || "Relocation Policy",
    employeeType: EMPLOYEE_TYPE_LABELS[employeeTypeFor(p)], homeOwnerType: HOMEOWNER_TYPE_LABELS[homeownerTypeFor(p)],
    policyEffectiveDate: p.effectiveDate, policyEndDate: p.expirationDate,
    createdDate: p.effectiveDate, createdBy: 1, createdByName: "USER1",
    updatedDate: p.effectiveDate, updatedBy: 1, updatedByName: "USER1"
  }));
  s.json({ data: { policyBenefitsConfigEmployeeResponseList: list } });
});

// Called by PolicyContainerComponent.getGeneralInfo() BEFORE the tab data loads
// — this response gets merged in and re-patches the form afterward, so if it's
// missing or wrong-shaped, it silently blanks out most of the dropdowns even
// though the /policies/:id/benefits/:benefitId route above is correct.
// Real endpoint: GET /policies/{id} — flat object, NOT wrapped in { data: ... }.
app.get("/policies/:id", (q, s) => {
  const p = policy(q.params.id) || db.policies[0];
  s.json({
    ...generalInfoFor(p, null),
    corporationPolicyId: p.id,
    clientName: p.company ? p.company.name : "",
    clientId: p.companyId,
    policyName: p.name
  });
});

// Open a specific policy for editing — General Information tab + header
app.get("/policies/:id/benefits/:benefitId", (q, s) => {
  const p = policy(q.params.id) || db.policies[0];
  s.json({
    data: {
      ...generalInfoFor(p, q.params.benefitId),
      corporationPolicyId: num(q.params.id),
      benefitId: num(q.params.benefitId),
      clientName: p.company ? p.company.name : "",
      clientId: p.companyId,
      policyName: p.name
    }
  });
});

// Sidebar tab list for a policy — derived from that policy's own real benefits.
// The real endpoint only passes a benefitId, so we find which policy owns it.
app.get("/benefit/:id/menus", (q, s) => {
  const bId = num(q.params.id);
  const owningPolicy = db.policies.find(p => (p.benefits || []).some(b => b.id === bId)) || db.policies[0];
  const menu = benefitMenuFor(owningPolicy);
  s.json({ data: { policyBenefitMenuResponseObjectList: menu } });
});

// Client search dropdown ("Add New Policy Form")
app.get("/companies", (q, s) => {
  const filterBy = (q.query.filterBy || "").toString().toLowerCase();
  const list = db.companies
    .filter(c => !filterBy || c.name.toLowerCase().includes(filterBy) || String(c.id).includes(filterBy))
    .map(c => ({ companyId: c.id, companyName: c.name }));
  s.json({ data: list });
});

// Client's existing policy list (second dropdown in "Add New Policy Form")
app.get("/policies", (q, s) => {
  const companyId = num(q.query.companyId);
  const list = db.policies
    .filter(p => companyId == null || p.companyId === companyId)
    .map(p => ({ corporationPolicyId: p.id, policyDescription: p.name, companyId: p.companyId }));
  s.json({ data: { corporationPoliciesList: list } });
});
// ===== End of added routes =====


app.get("/benefits",(q,s)=>{let r=[...db.benefits];if(q.query.policyId)r=r.filter(x=>String(x.policyId)===String(q.query.policyId));if(q.query.type)r=r.filter(x=>x.type===q.query.type);s.json(r)});
app.get("/benefits/group-benefits-list",(q,s)=>s.json(db.benefits));
// Real endpoint used by the Pre-Acceptance tab — needs BOTH benefitId and the
// sub-benefit id (paId/sbid), not just benefitId. Must be registered before
// the generic one-ID route below, or Express would never reach this one.
app.get("/benefits/:benefitId/pre-acceptance/:paId", (q, s) => {
  s.json({
    data: {
      preAcceptanceBenefitId: num(q.params.paId),
      candidateSelectionInd: "Y", candidateSelectionEmpTypeInd: "N", candidateSelectionHomeTypeInd: "N",
      preAcceptanceCandidateSelectionList: [],
      transportationInd: "N", tripTransportationEmpTypeInd: "N", tripTransportationHomeTypeInd: "N",
      preAcceptanceTransportationList: [],
      lodgingInd: "Y", tripLodgingEmpTypeInd: "N", tripLodgingHomeTypeInd: "N",
      preAcceptanceLodgingList: [{ numberOfNights: 3, maxAmount: null, grossUpInd: "N", reimbursedByCode: "AIRES", comments: "" }],
      mealsInd: "N", tripMealsEmpTypeInd: "N", tripMealsHomeTypeInd: "N",
      preAcceptanceMealsList: [],
      benefitComment: "", benefitCode: "PREACCEPTANCE", benefitTypeCode: "PDT"
    }
  });
});

// Save/update routes for the Pre-Acceptance tabs — triggered by "Next"/"Save as
// Draft"/"Submit". This is a mock, so we just accept the payload and echo
// success; the real app doesn't read specific fields back from the response,
// it just needs a successful (2xx) reply to proceed.
app.put("/benefits/:benefitId/pre-acceptance/:paId", (q, s) => {
  s.json({ data: { ...q.body, preAcceptanceBenefitId: num(q.params.paId) } });
});
app.post("/benefits/:benefitId/pre-acceptance", (q, s) => {
  s.status(201).json({ data: { ...q.body, preAcceptanceBenefitId: Date.now() } });
});
app.get("/benefits/:id/us-rental-assistance-benefits",(q,s)=>{let b=benefit(q.params.id);b?s.json({benefitId:num(q.params.id),enabled:b.type==="RENTAL",currency:"USD",options:[{code:"MONTHLY",label:"Monthly Rental Assistance"},{code:"LUMP_SUM",label:"Lump Sum Rental Assistance"}]}):s.status(404).json({message:"Benefit not found"})});
app.get("/benefits/:id",(q,s)=>{let b=benefit(q.params.id);b?s.json(b):s.status(404).json({message:"Benefit not found"})});
app.post("/save-policy",(q,s)=>{let p=q.body||{},id=num(p.id||p.policyId)||Math.max(...db.policies.map(x=>x.id),1000)+1,c=p.company||db.companies.find(x=>x.id===num(p.companyId))||db.companies[0],cur=policy(id),u={...(cur||{id,policyId:id,policyNumber:`POL-2026-${String(id).padStart(5,"0")}`,name:"New Development Policy",status:"DRAFT",effectiveDate:"2026-01-01",expirationDate:"2026-12-31",currency:"USD",version:1}),...p,id,policyId:id,company:c},i=db.policies.findIndex(x=>x.id===id);i>=0?db.policies[i]=u:db.policies.push(u);save();s.status(i>=0?200:201).json(u)});
app.get("/clone-policy/from/:from/to/:to", (q,s)=>{ const src=policy(q.params.from); if(!src)return s.status(404).json({message:"Source policy not found"}); const c=JSON.parse(JSON.stringify(src)),id=num(q.params.to); c.id=id;c.policyId=id;c.policyNumber=`POL-2026-${String(id).padStart(5,"0")}`;c.name=`${c.name} (Copy)`;c.status="DRAFT"; db.policies.push(c);save();s.json(c); });
app.post("/clone-policy/from/:from/to/:to",(q,s)=>{let src=policy(q.params.from);if(!src)return s.status(404).json({message:"Source policy not found"});let c=JSON.parse(JSON.stringify(src)),id=num(q.params.to);c.id=id;c.policyId=id;c.policyNumber=`POL-2026-${String(id).padStart(5,"0")}`;c.name=`${c.name} (Copy)`;c.status="DRAFT";db.policies.push(c);save();s.status(201).json(c)});
app.delete("/delete-policy/:id",(q,s)=>{let id=num(q.params.id),n=db.policies.length;db.policies=db.policies.filter(x=>x.id!==id&&x.policyId!==id);save();s.json({success:true,id,deleted:n!==db.policies.length})});

// Additional Aires-like routes used by the Angular application.
// (note: /policies/:id/benefits/:benefitId is now defined earlier, in the
// corrected-shape block, so it isn't duplicated here)
app.get("/benefit-configuration/:id", (q,s) => {
  const b = benefit(q.params.id);
  s.json(b || {benefitId:num(q.params.id), benefitTypeCode:"CORE", enabled:true, configuration:{}});
});
app.post("/benefit-configuration", (q,s) => s.status(201).json({...q.body, id:q.body?.id||Date.now()}));
app.get("/benefits/:id/benefit-configuration", (q,s) => {
  const b=benefit(q.params.id);
  s.json(b || {benefitId:num(q.params.id), benefitTypeCode:"CORE", enabled:true, configuration:{}});
});
app.get("/benefits/:id/menus", (q,s) => s.json(db.menus));
app.get("/benefits/:id/:resource", (q,s) => {
  const b=benefit(q.params.id);
  if (!b) return s.status(404).json({message:"Benefit not found"});
  const resource=q.params.resource;
  s.json({benefitId:b.id, enabled:true, resource, data:[], benefit:b});
});
app.get("/flex-policies/benefits/:id/flex-setup", (q,s) => s.json({
  policyBenefitConfigId:num(q.params.id), enabled:true, points:100, currency:"USD", setup:{}
}));
app.post("/flex-policies/benefits/:id/flex-setup", (q,s) => s.status(201).json({
  id:Date.now(), policyBenefitConfigId:num(q.params.id), enabled:true, ...q.body
}));
app.put("/flex-policies/benefits/:id/flex-setup/:setupId", (q,s) => s.json({
  id:num(q.params.setupId), policyBenefitConfigId:num(q.params.id), enabled:true, ...q.body
}));
app.get("/flex-benefits/benefits/:id/custom-bundles", (q,s) => s.json([]));
app.post("/flex-benefits/benefits/:id/custom-bundles", (q,s) => s.status(201).json({...q.body,id:Date.now()}));
app.delete("/flex-benefits/benefits/:id/custom-bundles/:bundleId", (q,s) => s.json({success:true,id:num(q.params.bundleId)}));

// Common benefit-specific collections used by the UI.
for (const resource of [
  "assignment-housing","home-leave-benefits","language-training-benefits",
  "cultural-training-benefits","final-move-benefits","us-rental-assistance-benefits",
  "pre-acceptance","household-goods","temporary-living","immigration",
  "home-purchase","home-sale","property-management","tax-assistance"
]) {
  app.get(`/benefits/:id/${resource}`, (q,s) => {
    const b=benefit(q.params.id);
    s.json({benefitId:num(q.params.id), enabled:!!b, resource, data:[], benefit:b||null});
  });
}

// Generic fallback for every benefit tab's save (POST) and update (PUT) calls
// that don't have a specific handler above (Immigration, House Hunting Trip,
// Home Leave, Cultural Training, Duplicate Housing, US Rental Assistance,
// etc). All of these follow the same pattern:
//   POST /benefits/{benefitId}/{tab-path}            (create)
//   PUT  /benefits/{benefitId}/{tab-path}/{subId}     (update)
// The real app doesn't read specific fields back from these responses — it
// just needs a successful reply to move to the next tab — so we accept
// whatever was submitted and echo it back rather than adding ~15 nearly
// identical routes individually.
app.post(/^\/benefits\/\d+\/[a-z-]+$/i, (q, s) => {
  s.status(201).json({ data: { ...q.body, id: Date.now() } });
});
app.put(/^\/benefits\/\d+\/[a-z-]+\/\d+$/i, (q, s) => {
  s.json({ data: { ...q.body } });
});

app.use((q,s)=>s.status(404).json({message:"Endpoint not implemented",method:q.method,path:q.path}));
app.listen(PORT,"0.0.0.0",()=>console.log(`Aires-like API running on port ${PORT}`));
