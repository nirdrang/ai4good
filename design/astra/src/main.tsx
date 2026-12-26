import React from "react";
import { createRoot } from "react-dom/client";
import { CreditSourceContext } from "@/components/account/credit-source";
import App from "./App";
import { ORG_HOME_CREDIT } from "./org-home-fixture-data";
import "./tailwind.css";
import "./styles.css";

const sampleCredit = async () => ORG_HOME_CREDIT;

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <React.StrictMode>
      <CreditSourceContext.Provider value={sampleCredit}>
        <App />
      </CreditSourceContext.Provider>
    </React.StrictMode>,
  );
