import { Button } from "@/components/ui/button"
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Nav } from "@/components/nav/Nav";
import { Meals } from "@/pages/Recipes";
import { Diary } from "./pages/Diary";
import { PlusIcon } from "lucide-react";
import { Popover, PopoverContent, PopoverDescription, PopoverTrigger } from "./components/ui/popover";
import { UpsertRecipe } from "./components/add-new-recipe/AddNewRecipe";
import { LogMeal } from "./components/log-meal/LogMeal";
import { ScrollArea } from "./components/ui/scroll-area";


export function App() {
  return (
    <BrowserRouter>
        {/* <div className="flex min-h-svh p-6">
          <div className="flex max-w-md min-w-0 flex-col gap-4 text-sm leading-loose">
            <div>
              <h1 className="font-medium">Project ready!</h1>
              <p>You may now add components and start building.</p>
              <p>We&apos;ve already added the button component for you.</p>
              <Button className="mt-2">Button</Button>
            </div>
            <div className="font-mono text-xs text-muted-foreground">
              (Press <kbd>d</kbd> to toggle dark mode)
            </div>
          </div>
        </div> */}
        <div className="grid h-svh min-w-screen w-screen grid-rows-[minmax(0,1fr)_auto] overflow-hidden p-6">
          <ScrollArea className="min-h-0 w-full rounded-md p-4">
            <Routes>
              <Route path="/recipes" element={<Meals />} />
              <Route path="/diary" element={<Diary />} />
            </Routes>
          </ScrollArea>

          <div className="flex flex-row justify-flex-start gap-4">
            <Popover>
              <PopoverTrigger render={<Button size="lg" className="rounded-full" />}>
                <PlusIcon />
              </PopoverTrigger>
              <PopoverContent align="center" className="flex flex-col justify-center justify-items-center p-4">
                <PopoverDescription>what
                </PopoverDescription>
                <div className="flex flex-col gap-3">
                  <UpsertRecipe triggerContent="recipe" />
                  <LogMeal />
                  <Button>activity</Button>
                  <Button>water</Button>
                  <Button>weight</Button>
                </div>
              </PopoverContent>
            </Popover>
            <Nav></Nav>
        </div>
        </div>
    </BrowserRouter>
  )
}

export default App
