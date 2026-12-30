// Local fixtures use the same routing, status and final payloads as /ws.
(() => {
  if (!window.ioaMode.mock) return;

  const catalog = {
    VideoAgent: ["VIDEO_KEYFRAME_EXTRACTION", "提取指定时间点的画面"],
    KeyframeAgent: ["KEYFRAME_RETRIEVAL", "检索关联的关键帧"],
    TrafficAgent: ["TRAFFIC_RISK", "分析道路通行风险"],
    MeteorologyAgent: ["WEATHER_QUERY", "查询目标区域的天气"],
    MapAgent: ["MAP_LOOKUP", "定位道路与周边设施"],
    ReportAgent: ["REPORT_GENERATION", "整理现场信息与处置建议"],
    DiscoveryAgent: ["AGENT_DISCOVERY", "按任务匹配可用的 Agent"],
    RegistryAgent: ["REGISTRY_LOOKUP", "查询本地注册信息"],
  };

  const scenarios = {
    video: {
      match: /视频|关键帧|截帧|画面|video|frame/i,
      example: "提取示例视频第 3 秒的关键帧，描述道路情况。",
      label: "视频关键帧",
      agents: ["VideoAgent", "KeyframeAgent", "TrafficAgent"],
      status: "提取关键帧",
      answer: "示例视频第 3 秒，前方有一辆罐车，左侧有一辆轿车。夜间视线有限，建议保持车距。",
    },
    report: {
      match: /报告|事故|报警|救援|report|accident|emergency/i,
      example: "根据示例路况生成一份事故风险报告。",
      label: "风险报告",
      agents: ["ReportAgent", "TrafficAgent", "MapAgent"],
      status: "汇总道路风险",
      answer: "夜间道路风险报告\n现场情况：前方罐车遮挡部分视野，左侧有车辆并行。\n建议：保持车距，避免在罐车盲区停留。\n未向任何机构发送通知。",
      steps: [
        { agent: "TrafficAgent", text: "标记大车盲区和夜间视距风险。" },
        { agent: "ReportAgent", text: "合并风险项，生成驾驶建议。" },
      ],
    },
    weather: {
      match: /天气|气象|下雨|气温|降雨|weather|rain|forecast/i,
      example: "北京今天的天气适合出行吗？",
      label: "天气查询",
      agents: ["MeteorologyAgent", "MapAgent", "TrafficAgent"],
      status: "查询示例气象数据",
      answer: "示例地点为北京。多云，18–24 °C，西北风 2 级，能见度 10 公里。适宜出行，晚间可带一件薄外套。",
    },
    traffic: {
      match: /路况|交通|地图|路线|拥堵|traffic|map|route/i,
      agents: ["TrafficAgent", "MapAgent", "MeteorologyAgent"],
      status: "比较规划路线",
      answer: "示例路段东向车流密集。主路预计 32 分钟，辅路预计 24 分钟，建议从下一出口转辅路。",
    },
    discovery: {
      agents: ["DiscoveryAgent", "RegistryAgent", "VideoAgent"],
      status: "检索本地能力目录",
      answer: "可以试试“提取视频第 3 秒的关键帧”“查询北京天气”“查看路况”或“生成风险报告”。也可以附加一段本地视频预览关键帧。",
    },
  };

  function requestedSeconds(text) {
    const raw = text.match(/(\d+(?:\.\d+)?|[零一二三四五六七八九十])\s*(?:秒|s\b|seconds?\b)/i)?.[1];
    if (!raw) return 3;
    const digit = "零一二三四五六七八九十".indexOf(raw);
    return digit < 0 ? Number(raw) : digit;
  }

  // Decode only a bounded preview in the browser. No file bytes leave this tab.
  async function previewFrame(file, seconds) {
    const video = document.createElement("video");
    const url = URL.createObjectURL(file);
    let timer;
    try {
      await new Promise((resolve, reject) => {
        const fail = () => reject(new Error("无法解码这段视频，请更换浏览器支持的视频或试用内置示例。"));
        timer = setTimeout(fail, 8000);
        video.onerror = fail;
        video.onloadedmetadata = () => {
          if (!Number.isFinite(video.duration) || !video.videoWidth) return fail();
          video.currentTime = Math.min(seconds, Math.max(0, video.duration - 0.05));
        };
        video.onseeked = resolve;
        video.muted = true;
        video.src = url;
      });
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 800 / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
      return {
        text: `已在浏览器内截取本地视频 ${video.currentTime.toFixed(2)} 秒处的画面。Mock 仅预览帧，未调用模型识别内容。`,
        images: [{ data_uri: canvas.toDataURL("image/jpeg", 0.85) }],
      };
    } finally {
      clearTimeout(timer);
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
    }
  }

  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

  async function run(text, file, emit) {
    const scenario = file ? scenarios.video
      : Object.values(scenarios).find(item => item.match?.test(text)) || scenarios.discovery;
    const candidates = scenario.agents.map((agent_name, i) => {
      const [capability, description] = catalog[agent_name];
      return { agent_name, capability, description, final_pct: [94.25, 82.6, 67.1][i], net_pct: [84, 55, 27][i] };
    });
    const selected_agent = candidates[0];
    emit({ type: "ack" });
    await delay(220);
    emit({ type: "routing", data: { selected_agent, candidates } });
    await delay(320);
    emit({ type: "status", data: { message: scenario.status } });
    const answer = file ? await previewFrame(file, requestedSeconds(text)) : { text: scenario.answer };
    if (!file && (scenario === scenarios.video || scenario === scenarios.report)) {
      answer.images = [{ url: "img/mock-road-3s.jpg" }];
    }
    await delay(450);
    emit({ type: "final", data: {
      status: "ok", selected_agent, candidates, answer,
      trace: { steps: scenario.steps || [] },
    } });
  }

  window.ioaMock = {
    run,
    examples: Object.values(scenarios).filter(item => item.example),
  };
})();
