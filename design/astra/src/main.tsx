import React from "react";
import { createRoot } from "react-dom/client";
import { CreditProvider } from "@/components/ngo-credit";
import App from "./App";
import { creditFixturePort, creditSelection } from "./ngo-credit-fixture-port";
import "./tailwind.css";
import "./styles.css";

const creditPort = creditFixturePort(creditSelection());

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <React.StrictMode>
      <CreditProvider port={creditPort}>
        <App />
      </CreditProvider>
    </React.StrictMode>,
  );
