import Experience from "../components/experience";
import GameHost from "../components/game/game-host";
import Portfolio from "../components/portfolio";

export default function Home() {
  return (
    <>
      <div id="page2d">
        <Portfolio />
      </div>
      {/* Shown from first paint in 3D mode, until the interactive loader takes over */}
      <div className="boot-loader" aria-hidden="true">
        <div className="w-[260px]">
          <p className="text-[20px] font-semibold text-[#eceae5] [font-family:var(--font-display)] [font-variation-settings:'wdth'_118]">
            Amine Telouani
          </p>
          <div className="mt-5 h-[3px] overflow-hidden rounded-full bg-[#303237]">
            <div className="h-full w-[4%] rounded-full bg-[#ffb23f]" />
          </div>
          <p className="mt-3 flex justify-between text-[13px] text-[#a3a3a0]">
            <span>Loading 3D engine</span>
            <span className="tabular">4%</span>
          </p>
        </div>
      </div>
      <Experience />
      <GameHost />
    </>
  );
}
