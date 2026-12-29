import { render } from "svelte/server";
import Screen from "./Screen.svelte";

console.log(render(Screen).body);
