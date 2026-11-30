import { Composition } from "remotion";
import { LenisIntro } from "./LenisIntro";
import { RouteDraw } from "./RouteDraw";
import { AIScan } from "./AIScan";
import { ColumnChart } from "./ColumnChart";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="LenisIntro" component={LenisIntro} durationInFrames={180} fps={30} width={1920} height={1080} />
      <Composition id="RouteDraw" component={RouteDraw} durationInFrames={210} fps={30} width={1920} height={1080} />
      <Composition id="AIScan" component={AIScan} durationInFrames={210} fps={30} width={1920} height={1080} />

      {/* 발표자료 막대 차트: 슬라이드의 차트 자리 크기 그대로 */}
      <Composition
        id="ChartCase"
        component={ColumnChart}
        durationInFrames={90}
        fps={30}
        width={1728}
        height={530}
        defaultProps={{
          legend: [{ label: "최단 경로", color: "#ED5C54" }, { label: "Lenis", color: "#1B64DA" }],
          barWidth: 130,
          bars: [
            { label: "계단", value: 1, display: "1곳", color: "#ED5C54", group: 0 },
            { label: "계단", value: 0, display: "0곳", color: "#1B64DA", group: 0 },
            { label: "최대 경사", value: 1, display: "30%", color: "#ED5C54", group: 1 },
            { label: "최대 경사", value: 0.587, display: "17.6%", color: "#1B64DA", group: 1 },
            { label: "가파른 구간", value: 1, display: "575m", color: "#ED5C54", group: 2 },
            { label: "가파른 구간", value: 0.797, display: "458m", color: "#1B64DA", group: 2 },
          ],
        }}
      />
      <Composition
        id="ChartSolve"
        component={ColumnChart}
        durationInFrames={90}
        fps={30}
        width={580}
        height={580}
        defaultProps={{
          barWidth: 170,
          bars: [
            { label: "최단", sub: "450m · 8분", value: 1, display: "227m", color: "#ED5C54" },
            { label: "Lenis", sub: "615m · 10분", value: 0.621, display: "141m", color: "#1B64DA" },
          ],
        }}
      />
      <Composition
        id="ChartResult"
        component={ColumnChart}
        durationInFrames={90}
        fps={30}
        width={1728}
        height={520}
        defaultProps={{
          dark: true,
          barWidth: 170,
          bars: [
            { label: "부산역 → 초량6동", sub: "캐리어 · 311m → 88m", value: 1, display: "−72%", color: "#66A1FF" },
            { label: "초량6동 → 새부산병원", sub: "유아차 · 227m → 141m", value: 0.528, display: "−38%", color: "#1B64DA" },
            { label: "부산역 → 이바구캠프", sub: "유아차 · 계단 1 → 0", value: 0.278, display: "−20%", color: "#1B64DA" },
          ],
        }}
      />
      <Composition
        id="ChartModel"
        component={ColumnChart}
        durationInFrames={90}
        fps={30}
        width={1144}
        height={520}
        defaultProps={{
          barWidth: 150,
          bars: [
            { label: "계단", sub: "정밀도 0.642 · 재현율 0.591", value: 0.639, display: "0.639", color: "#1B64DA" },
            { label: "턱", sub: "학습 박스 2,059개", value: 0.343, display: "0.343", color: "#66A1FF" },
            { label: "경사로", sub: "학습 박스 583개", value: 0.318, display: "0.318", color: "#66A1FF" },
          ],
        }}
      />
      <Composition
        id="ChartFound"
        component={ColumnChart}
        durationInFrames={90}
        fps={30}
        width={944}
        height={520}
        defaultProps={{
          dark: true,
          title: "AI가 찾은 장애물 1,076개",
          barWidth: 140,
          bars: [
            { label: "경사로", value: 1, display: "652", color: "#66A1FF" },
            { label: "계단", value: 0.571, display: "372", color: "#1B64DA" },
            { label: "턱", value: 0.08, display: "52", color: "#ED5C54" },
          ],
        }}
      />
    </>
  );
};
