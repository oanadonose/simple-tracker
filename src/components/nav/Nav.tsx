
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import { useLocation, useNavigate } from "react-router-dom";

const paths = {
    RECIPES: "recipes",
    DIARY: "diary"
};

export const Nav = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const isCurrentActivePage = (pageKey: string) => location.pathname.includes(pageKey);

    return (
        <NavigationMenu className="flex-none">
            <NavigationMenuList className="gap-10">
                <NavigationMenuLink 
                    onClick={() => navigate(`/${paths.RECIPES}`)}
                    active={isCurrentActivePage(paths.RECIPES)}
                    style={{ textDecoration: isCurrentActivePage(paths.RECIPES) ? 'underline' : 'none'}}
                >
                  {paths.RECIPES}
                </NavigationMenuLink>
                <NavigationMenuLink 
                    onClick={() => navigate(`/${paths.DIARY}`)}
                    active={isCurrentActivePage(paths.DIARY)}
                    style={{ textDecoration: isCurrentActivePage(paths.DIARY) ? 'underline' : 'none'}}
                >
                  {paths.DIARY}
                </NavigationMenuLink>
            </NavigationMenuList>
          </NavigationMenu>
    )
}