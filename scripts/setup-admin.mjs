// One-time setup for the admin page. Adds to Hygraph:
//   - a "Product details" field on the Product model
//   - a "Site content" model that holds the page text changed on /admin
//
//   npm install --no-save @hygraph/management-sdk
//   node --env-file=.env.local scripts/setup-admin.mjs          (preview)
//   node --env-file=.env.local scripts/setup-admin.mjs --apply  (create)
//
// HYGRAPH_TOKEN needs Management API permission to read and update models and
// to create models and fields. Existing models and content are not changed.
import sdk from "@hygraph/management-sdk";

const token = process.env.HYGRAPH_TOKEN;
if (!token) {
  console.error(
    "Set HYGRAPH_TOKEN first. See the notes at the top of this file."
  );
  process.exit(1);
}

const client = new sdk.Client({
  endpoint:
    "https://api-ap-south-1.hygraph.com/v2/clefu7dgi02r601up2w9175vf/master",
  authToken: token,
});

client.createSimpleField({
  modelApiId: "Product",
  apiId: "details",
  displayName: "Product details",
  description: "One detail per line",
  type: "STRING",
});
client.createModel({
  apiId: "SiteContent",
  apiIdPlural: "SiteContents",
  displayName: "Site content",
  description: "Page text changed on the site's admin page",
});
client.createSimpleField({
  modelApiId: "SiteContent",
  apiId: "key",
  displayName: "Key",
  type: "STRING",
  isRequired: true,
  isUnique: true,
  isTitle: true,
});
client.createSimpleField({
  modelApiId: "SiteContent",
  apiId: "data",
  displayName: "Text",
  type: "JSON",
});

if (process.argv.includes("--apply")) {
  const result = await client.run(true);
  if (result.errors) {
    console.error("Hygraph rejected the change:", result.errors);
    process.exit(1);
  }
  console.log("Hygraph is ready for the admin page:", result.status ?? result);
} else {
  console.log(JSON.stringify(client.dryRun(), null, 2));
  console.log("\nPreview only. Run again with --apply to make the change.");
}
