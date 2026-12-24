import { defineConfig } from "wxt";
export default defineConfig({
  srcDir: "src",
  outDir: "dist",
  modules: ["@wxt-dev/module-react"],
  manifestVersion: 3,
  manifest: ({ browser }) => ({
    name: "HubFetch",
    description:
      "Copy model and dataset download commands for Hugging Face, HF-Mirror and ModelScope.",
    permissions: ["storage"],
    host_permissions: [
      "https://huggingface.co/*",
      "https://hf-mirror.com/*",
      "https://modelscope.cn/*",
    ],
    ...(browser === "firefox"
      ? {
          browser_specific_settings: {
            gecko: {
              id: "hubfetch@zhtstar.github.io",
              strict_min_version: "128.0",
              data_collection_permissions: {
                required: ["websiteContent", "searchTerms"],
              },
            },
          },
        }
      : {}),
  }),
});
