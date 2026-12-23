// One-time setup: adds the "Product" model used by the Shop page to Hygraph.
//
//   npm install --no-save @hygraph/management-sdk
//   HYGRAPH_TOKEN=<token> node scripts/create-product-model.mjs          (preview)
//   HYGRAPH_TOKEN=<token> node scripts/create-product-model.mjs --apply  (create)
//
// The token is a Permanent Auth Token (Hygraph > Project settings > Access)
// with Management API permission to read and create models and fields.
// It only adds a new model; existing models and content are not touched.
import sdk from "@hygraph/management-sdk";

const token = process.env.HYGRAPH_TOKEN;
if (!token) {
  console.error("Set HYGRAPH_TOKEN first. See the notes at the top of this file.");
  process.exit(1);
}

const client = new sdk.Client({
  endpoint:
    "https://api-ap-south-1.hygraph.com/v2/clefu7dgi02r601up2w9175vf/master",
  authToken: token,
  name: "create-product-model",
});

const modelApiId = "Product";

client.createModel({
  apiId: modelApiId,
  apiIdPlural: "Products",
  displayName: "Product",
  description: "An item on the Shop page",
});
client.createSimpleField({
  modelApiId,
  apiId: "title",
  displayName: "Title",
  type: "STRING",
  isRequired: true,
  isTitle: true,
});
client.createSimpleField({
  modelApiId,
  apiId: "affiliateLink",
  displayName: "Affiliate link",
  description: "Paste the link from the Flipkart affiliate link generator",
  type: "STRING",
  isRequired: true,
});
client.createRelationalField({
  modelApiId,
  apiId: "image",
  displayName: "Image",
  description: "Upload a photo, or leave empty and fill in Image address",
  type: "ASSET",
  reverseField: {
    modelApiId: "Asset",
    apiId: "imageProduct",
    displayName: "Product image",
    isHidden: true,
  },
});
client.createSimpleField({
  modelApiId,
  apiId: "imageUrl",
  displayName: "Image address",
  description: "Right-click a product photo, copy its address and paste it here",
  type: "STRING",
});
client.createSimpleField({
  modelApiId,
  apiId: "price",
  displayName: "Price (₹)",
  type: "FLOAT",
});
client.createSimpleField({
  modelApiId,
  apiId: "description",
  displayName: "Short description",
  type: "STRING",
});

if (process.argv.includes("--apply")) {
  const result = await client.run(true);
  if (result.errors) {
    console.error("Hygraph rejected the change:", result.errors);
    process.exit(1);
  }
  console.log("Product model created:", result.status ?? result);
} else {
  console.log(JSON.stringify(client.dryRun(), null, 2));
  console.log("\nPreview only. Run again with --apply to create the model.");
}
