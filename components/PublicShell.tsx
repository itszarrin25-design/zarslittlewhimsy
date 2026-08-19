import SiteFooter from "./SiteFooter";import PublicContentTransition from "./PublicContentTransition";
export default function PublicShell({children}:{children:React.ReactNode}){return <><PublicContentTransition>{children}</PublicContentTransition><SiteFooter/></>}
