import * as React from "react";
import * as jsx from "react/jsx-runtime";
import { mount } from "./mount";
import * as kit from "./screens/kit";

Object.assign(window, {
  ai4good: { mount, modules: { react: React, "react/jsx-runtime": jsx, "./kit": kit } },
});
