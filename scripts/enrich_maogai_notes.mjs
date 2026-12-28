import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MAOGAI_PATH = path.resolve(__dirname, '../public/data/subjects/maogai.json');

const MAOGAI_SECTIONS_BY_CH = {
  0: [
    {
      id: 'mg-ch0-s1',
      title: '1. 马克思主义中国化时代化的必要性',
      badge: '重点',
      html: `
        <ul>
          <li>马克思主义中国化同时包含着<strong>马克思主义时代化</strong>的意蕴，二者紧密联系、不可分割。</li>
          <li>（1）推进马克思主义中国化时代化，是<strong>马克思主义理论本身发展的内在要求</strong>。马克思主义只有本土化才能落地生根，只有时代化才能充满生机。</li>
          <li>（2）推进马克思主义中国化时代化，是<strong>解决中国实际问题的客观需要</strong>。中国革命、建设、改革的实践必须从中国具体国情出发。</li>
        </ul>
      `
    },
    {
      id: 'mg-ch0-s2',
      title: '2. 马克思主义中国化时代化的科学内涵（“两个结合”）',
      badge: '重点',
      html: `
        <ul>
          <li>（1）运用马克思主义的<strong>立场、观点和方法</strong>，观察时代、把握时代、引领时代，<strong>解决中国革命、建设、改革中的实际问题</strong>。</li>
          <li>（2）总结和提炼中国革命、建设、改革的实践经验并将其上升为理论，不断丰富和发展马克思主义的理论宝库，<strong>赋予马克思主义以新的时代内涵</strong>。</li>
          <li>（3）运用中国人民喜闻乐见的<strong>民族语言</strong>来阐述马克思主义，使其<strong>植根于中华优秀传统文化的土壤之中</strong>，具有中国特色、中国风格、中国气派。</li>
          <li>核心抓手：坚持把马克思主义基本原理同<strong>中国具体实际相结合</strong>、同<strong>中华优秀传统文化相结合</strong>（“两个结合”）。</li>
        </ul>
      `
    },
    {
      id: 'mg-ch0-s3',
      title: '3. 历史进程与理论成果之间的内在关系',
      badge: '重点',
      html: `
        <ul>
          <li><strong>1938 年党的六届六中全会</strong>，毛泽东在《论新阶段》政治报告中首次明确提出“<strong>马克思主义的中国化</strong>”的重大命题。</li>
          <li>理论成果脉络：<strong>毛泽东思想</strong>（第一次历史性飞跃）→ <strong>中国特色社会主义理论体系</strong>（邓小平理论、“三个代表”重要思想、科学发展观，新的飞跃）→ <strong>习近平新时代中国特色社会主义思想</strong>（新的飞跃，当代中国马克思主义、二十一世纪马克思主义）。</li>
          <li>相互关系：毛泽东思想与中国特色社会主义理论体系是<strong>一脉相承又与时俱进</strong>的关系（注意区分：中国特色社会主义理论体系<strong>不包括</strong>毛泽东思想，但毛泽东思想是其重要思想渊源）。</li>
        </ul>
      `
    }
  ],
  1: [
    {
      id: 'mg-ch1-s1',
      title: '1. 毛泽东思想形成发展的历史条件与过程',
      badge: '重点',
      html: `
        <ul>
          <li>时代背景：<strong>战争与革命</strong>成为时代主题（十月革命开辟了世界无产阶级社会主义革命的新时代）。</li>
          <li>实践基础：中国共产党领导人民进行<strong>革命和建设的成功实践</strong>。</li>
          <li>形成发展四阶段：
            <ol>
              <li><strong>萌芽（大革命时期）</strong>：《中国社会各阶级的分析》《湖南农民运动考察报告》，提出<strong>新民主主义革命的基本思想</strong>。</li>
              <li><strong>形成（土地革命战争时期）</strong>：《中国的红色政权为什么能够存在？》《井冈山的斗争》《星星之火，可以燎原》《反对本本主义》，提出并阐述<strong>农村包围城市、武装夺取政权</strong>的思想。</li>
              <li><strong>成熟（遵义会议后至抗战时期）</strong>：《实践论》《矛盾论》《〈共产党人〉发刊词》《新民主主义论》，系统阐述<strong>新民主主义革命理论</strong>；<strong>1945 年党的七大</strong>将毛泽东思想写入党章并确立为党的指导思想。</li>
              <li><strong>继续发展（解放战争与新中国成立后）</strong>：《论人民民主专政》《论十大关系》《关于正确处理人民内部矛盾的问题》，提出社会主义革命和建设理论。</li>
            </ol>
          </li>
        </ul>
      `
    },
    {
      id: 'mg-ch1-s2',
      title: '2. 毛泽东思想的主要内容与活的灵魂',
      badge: '必考',
      html: `
        <ul>
          <li>六大主要内容：新民主主义革命理论、社会主义革命和社会主义建设理论、革命军队建设和军事战略的理论、政策和策略的理论、思想政治工作和文化工作的理论、<strong>党的建设理论</strong>（首创着重从<strong>思想上建党</strong>）。</li>
          <li><strong>活的灵魂（三个基本方面，高频必背）</strong>：
            <ol>
              <li><strong>实事求是</strong>：毛泽东思想的<strong>精髓</strong>，党的思想路线的核心。坚持一切从实际出发、理论联系实际、在实践中检验真理和发展真理。</li>
              <li><strong>群众路线</strong>：党的<strong>生命线和根本工作路线</strong>。核心内容是“<strong>一切为了群众，一切依靠群众，从群众中来，到群众中去</strong>”。</li>
              <li><strong>独立自主</strong>：中华民族的优良传统，中国共产党、中华人民共和国立党立国的<strong>重要原则</strong>。坚持中国的事情必须由中国人民自己作主张、自己来处理。</li>
            </ol>
          </li>
        </ul>
      `
    },
    {
      id: 'mg-ch1-s3',
      title: '3. 毛泽东思想的历史地位与科学评价',
      badge: '重点',
      html: `
        <ul>
          <li>（1）<strong>马克思主义中国化时代化的第一个重大理论成果</strong>（也是中国化时代化的马克思主义的开篇之作）。</li>
          <li>（2）<strong>中国革命和建设的科学指南</strong>。</li>
          <li>（3）<strong>中国共产党和中国人民宝贵的精神财富</strong>。</li>
          <li>科学态度：必须把<strong>毛泽东思想</strong>与<strong>毛泽东晚年的错误</strong>严格区分开来；毛泽东的功绩是第一位的，错误是第二位的。</li>
        </ul>
      `
    }
  ],
  2: [
    {
      id: 'mg-ch2-s1',
      title: '1. 近代中国国情、主要矛盾与新民主主义革命总路线',
      badge: '必考',
      html: `
        <ul>
          <li>基本国情：<strong>半殖民地半封建社会</strong>（认清中国国情是认清和解决革命问题的基本依据）。</li>
          <li>主要矛盾：<strong>帝国主义和中华民族的矛盾</strong>（最主要矛盾）、<strong>封建主义和人民大众的矛盾</strong>。</li>
          <li>总路线（1948 年《在晋绥干部会议上的讲话》）：<strong>无产阶级领导的，人民大众的，反对帝国主义、封建主义和官僚资本主义的革命</strong>。</li>
          <li>关键考点速记：
            <ul>
              <li>革命对象（三座大山）：<strong>帝国主义（首要对象）</strong>、封建主义、官僚资本主义。</li>
              <li>革命动力：<strong>无产阶级（最基本动力）</strong>、<strong>农民（主力军，贫雇农是最可靠同盟军）</strong>、城市小资产阶级（可靠同盟者）、民族资产阶级（具有<strong>两面性</strong>：革命性与软弱性/妥协性）。</li>
              <li>革命领导权：<strong>无产阶级的领导权</strong>是中国革命的<strong>中心问题</strong>，也是区分新旧民主主义革命的<strong>根本标志</strong>。</li>
              <li>革命性质与前途：性质仍是<strong>资产阶级民主主义革命</strong>（不是无产阶级社会主义革命），但前途是<strong>社会主义</strong>。</li>
            </ul>
          </li>
        </ul>
      `
    },
    {
      id: 'mg-ch2-s2',
      title: '2. 新民主主义的基本纲领（政治、经济、文化）',
      badge: '重点',
      html: `
        <ul>
          <li><strong>政治纲领</strong>：推翻帝国主义和封建主义的统治，建立一个无产阶级领导的、以工农联盟为基础的、<strong>各革命阶级联合专政的新民主主义共和国</strong>（国体：各革命阶级联合专政；政体：<strong>民主集中制的人民代表大会制度</strong>）。</li>
          <li><strong>经济纲领（三大内容，选择必考）</strong>：
            <ol>
              <li>没收封建地主阶级的土地归<strong>农民所有</strong>（新民主主义革命的<strong>主要内容</strong>）；</li>
              <li>没收官僚资产阶级的垄断资本归<strong>新民主主义的国家所有</strong>（具有<strong>双重性质</strong>：反官僚资本的民主革命性质 + 反大资产阶级的社会主义革命性质）；</li>
              <li><strong>保护民族工商业</strong>（极具特色的经济政策）。</li>
            </ol>
          </li>
          <li><strong>文化纲领</strong>：无产阶级领导的人民大众的反帝反封建的文化，即<strong>民族的、科学的、大众的</strong>文化。</li>
        </ul>
      `
    },
    {
      id: 'mg-ch2-s3',
      title: '3. 革命道路与“三大法宝”',
      badge: '必考',
      html: `
        <ul>
          <li>革命道路：<strong>农村包围城市、武装夺取政权</strong>（必要条件：近代中国半殖民地半封建国情决定；可能性：政治经济发展极不平衡、群众基础、全国革命形势继续向前发展、相当力量红军存在、党的正确领导）。</li>
          <li>道路内容（<strong>工农武装割据</strong>）：以<strong>土地革命为基本内容</strong>、以<strong>武装斗争为主要形式</strong>、以<strong>农村革命根据地为战略阵地</strong>，三者密切结合。</li>
          <li><strong>三大法宝</strong>（《〈共产党人〉发刊词》）：
            <ol>
              <li><strong>统一战线</strong>：包含两个联盟——<strong>工农联盟（基础）</strong>与非劳动人民联盟（如民族资产阶级）；必须坚持<strong>独立自主</strong>原则，对顽固派实行“有理、有利、有节”斗争。</li>
              <li><strong>武装斗争</strong>：中国革命的特点和优点；建设新型人民军队必须坚持<strong>党对军队的绝对领导（根本原则）</strong>、<strong>全心全意为人民服务（唯一宗旨）</strong>。</li>
              <li><strong>党的建设</strong>：把<strong>思想建设放在首位</strong>，培育了<strong>理论联系实际、密切联系群众、批评与自我批评</strong>三大优良作风。</li>
            </ol>
          </li>
          <li>相互关系：<strong>统一战线和武装斗争</strong>是战胜敌人的两个基本武器，<strong>党的组织</strong>则是掌握这两个武器以实行对敌冲锋陷阵的英勇战士。</li>
        </ul>
      `
    }
  ],
  3: [
    {
      id: 'mg-ch3-s1',
      title: '1. 新民主主义社会的性质与过渡时期总路线',
      badge: '重点',
      html: `
        <ul>
          <li>社会性质：从 1949 年新中国成立到 1956 年社会主义改造基本完成，我国处于<strong>新民主主义社会</strong>——它不是一个独立的社会形态，而是属于<strong>社会主义体系的、逐步过渡到社会主义社会的过渡性质的社会</strong>。</li>
          <li>五种经济成分：<strong>国营经济（领导地位）</strong>、合作社经济（半社会主义性质）、个体经济、私人资本主义经济、国家资本主义经济（半社会主义性质）。</li>
          <li>过渡时期总路线（“<strong>一化三改</strong>”）：要在一个相当长的时期内，逐步实现国家的<strong>社会主义工业化（主体）</strong>，并逐步实现国家对农业、对手工业和对资本主义工商业的<strong>社会主义改造（两翼）</strong>——体现了<strong>发展生产力与变革生产关系的有机统一</strong>。</li>
        </ul>
      `
    },
    {
      id: 'mg-ch3-s2',
      title: '2. 农业、手工业与资本主义工商业的改造道路',
      badge: '必考',
      html: `
        <ul>
          <li><strong>农业改造</strong>：坚持<strong>自愿互利、典型示范、国家帮助</strong>原则，循序渐进走三步：
            <strong>互助组</strong>（社会主义萌芽性质）→ <strong>初级农业生产合作社</strong>（半社会主义性质）→ <strong>高级农业生产合作社</strong>（完全社会主义性质）。</li>
          <li><strong>手工业改造</strong>：坚持积极领导、稳步前进方针，经历<strong>供销小组</strong>（萌芽）→ <strong>供销合作社</strong>（半社会主义）→ <strong>生产合作社</strong>（完全社会主义）。</li>
          <li><strong>资本主义工商业改造（高频重点）</strong>：
            <ol>
              <li>采取<strong>和平赎买</strong>的方法（原因：民族资产阶级在社会主义时期仍具两面性——既有剥削工人牟利一面，又有拥护宪法、愿意接受改造一面）；</li>
              <li>采取<strong>从低级到高级的国家资本主义</strong>过渡形式：初级形式（委托加工、计划订货、统购包销、经销代销）→ 高级形式第一步<strong>个别企业公私合营</strong>（利润实行“<strong>四马分肥</strong>”：国家所得税、企业公积金、工人福利费、资方红利）→ 高级形式第二步<strong>全行业公私合营</strong>（实行“<strong>定息</strong>”制度，年息 5%）。</li>
              <li>把资本主义工商业者改造成为<strong>自食其力的社会主义劳动者</strong>。</li>
            </ol>
          </li>
        </ul>
      `
    },
    {
      id: 'mg-ch3-s3',
      title: '3. 社会主义基本制度的确立及其重大意义',
      badge: '重点',
      html: `
        <ul>
          <li>确立标志：<strong>1956 年底</strong>，三大改造基本完成，<strong>社会主义公有制</strong>成为我国社会的经济基础，标志着中国历史上长达数千年的阶级剥削制度的结束和<strong>社会主义基本制度的确立</strong>，我国开始进入<strong>社会主义初级阶段</strong>。</li>
          <li>历史意义：是中国历史上<strong>最深刻最伟大的社会变革</strong>，为当代中国一切发展进步奠定了根本政治前提和制度基础；使广大劳动人民真正成为国家的主人；极大地促进了我国社会生产力的发展，并丰富和发展了科学社会主义理论。</li>
        </ul>
      `
    }
  ],
  4: [
    {
      id: 'mg-ch4-s1',
      title: '1. 调动一切积极因素为社会主义事业服务（《论十大关系》）',
      badge: '重点',
      html: `
        <ul>
          <li><strong>1956 年《论十大关系》</strong>：标志着党<strong>探索中国社会主义建设道路的良好开端</strong>（提出“以苏为鉴”）。</li>
          <li>基本方针：<strong>努力把党内党外、国内国外的一切积极的因素，直接的、间接的积极因素，全部调动起来</strong>，为社会主义建设服务。</li>
          <li>结构特点：前五条主要讨论<strong>经济问题</strong>（第一条重工业和轻工业、农业的关系最为核心），后五条主要讨论<strong>政治生活和思想文化生活</strong>中的调动积极因素问题。</li>
        </ul>
      `
    },
    {
      id: 'mg-ch4-s2',
      title: '2. 正确认识和处理社会主义社会矛盾的思想',
      badge: '必考',
      html: `
        <ul>
          <li><strong>1957 年《关于正确处理人民内部矛盾的问题》</strong>系统阐述了社会主义社会矛盾学说：</li>
          <li>（1）<strong>基本矛盾</strong>：仍然是<strong>生产关系和生产力之间、上层建筑和经济基础之间</strong>的矛盾；性质是<strong>非对抗性</strong>的，可以通过社会主义制度本身不断得到解决（又相适应又相矛盾）。</li>
          <li>（2）<strong>主要矛盾（党的八大指出）</strong>：人民对于建立先进的工业国的要求同落后的农业国的现实之间的矛盾，人民对于经济文化迅速发展的需要同当前经济文化不能满足人民需要的状况之间的矛盾。</li>
          <li>（3）<strong>两类不同性质的社会矛盾</strong>：
            <ul>
              <li><strong>敌我矛盾</strong>：对抗性矛盾，必须用<strong>专政</strong>的方法解决；</li>
              <li><strong>人民内部矛盾</strong>：非对抗性矛盾，是在人民利益根本一致基础上的矛盾，必须用<strong>民主</strong>的方法（讨论、批评、说服教育）解决，并将其确立为<strong>国家政治生活的主题</strong>。</li>
            </ul>
          </li>
          <li>（4）解决人民内部矛盾的具体方针：政治思想领域实行“<strong>团结—批评—团结</strong>”；物质利益分配实行“<strong>统筹兼顾、适当安排</strong>”；科学文化领域实行“<strong>百花齐放、百家争鸣</strong>”；党与民主党派实行“<strong>长期共存、互相监督</strong>”。</li>
        </ul>
      `
    },
    {
      id: 'mg-ch4-s3',
      title: '3. 走中国工业化道路的思想与初步探索的经验教训',
      badge: '重点',
      html: `
        <ul>
          <li>工业化道路：提出以<strong>农业为基础、以工业为主导、以农轻重为序</strong>发展国民经济的总方针，以及一整套“两条腿走路”的方针。</li>
          <li>其他重要思想：“<strong>四个现代化</strong>”（现代农业、现代工业、现代国防、现代科学技术）战略目标；企业管理“<strong>两参一改三结合</strong>”（干部参加劳动、工人参加管理，改革不合理规章制度，工人群众、领导干部和技术人员三结合）；陈云“<strong>三个主体、三个补充</strong>”。</li>
          <li>历史经验教训：第一，必须把马克思主义与中国实际相结合，探索符合中国特点的社会主义建设道路；第二，必须正确认识社会主义社会的主要矛盾和根本任务，集中力量<strong>发展生产力</strong>；第三，必须从实际出发进行社会主义建设，不能急于求成；第四，必须发展社会主义民主，健全社会主义法制；第五，必须坚持党的<strong>民主集中制和集体领导制度</strong>，加强执政党建设。</li>
        </ul>
      `
    }
  ],
  5: [
    {
      id: 'mg-ch5-s1',
      title: '1. 中国特色社会主义理论体系形成发展的社会历史条件',
      badge: '重点',
      html: `
        <ul>
          <li>国际背景：<strong>和平与发展成为时代主题</strong>，世界多极化和经济全球化曲折发展，科技革命突飞猛进。</li>
          <li>历史条件：深刻总结我国社会主义建设<strong>正反两方面历史经验</strong>，并借鉴世界社会主义兴衰成败的历史教训。</li>
          <li>实践基础：我国<strong>改革开放和社会主义现代化建设的伟大实践</strong>。</li>
        </ul>
      `
    },
    {
      id: 'mg-ch5-s2',
      title: '2. 形成发展的四大历史阶段（对应大会必背）',
      badge: '重点',
      html: `
        <ul>
          <li><strong>开创阶段（邓小平理论）</strong>：1978 年<strong>十一届三中全会</strong>开启改革开放和社会主义现代化建设新时期；1982 年<strong>党的十二大</strong>邓小平首次提出“<strong>建设有中国特色的社会主义</strong>”重大命题；<strong>党的十五大</strong>确立邓小平理论为党的指导思想。</li>
          <li><strong>跨入新世纪（“三个代表”重要思想）</strong>：成功把中国特色社会主义<strong>推向 21 世纪</strong>；<strong>党的十六大</strong>将其确立为党的指导思想。</li>
          <li><strong>新形势下坚持和发展（科学发展观）</strong>：成功在新的历史起点上坚持和发展了中国特色社会主义；<strong>党的十八大</strong>将其确立为党的指导思想。</li>
          <li><strong>新时代新飞跃（习近平新时代中国特色社会主义思想）</strong>：党的十八大以来，推动党和国家事业取得历史性成就、发生历史性变革，中国特色社会主义进入<strong>新时代</strong>。</li>
        </ul>
      `
    }
  ],
  6: [
    {
      id: 'mg-ch6-s1',
      title: '1. 邓小平理论的首要基本理论问题、精髓与社会主义本质论',
      badge: '必考',
      html: `
        <ul>
          <li>首要的基本理论问题：<strong>什么是社会主义、怎样建设社会主义</strong>。</li>
          <li>思想路线（精髓）：<strong>解放思想、实事求是</strong>（1978 年重新确立；<strong>解放思想是实事求是的内在要求和前提，实事求是是解放思想的目的和归宿</strong>）。</li>
          <li><strong>社会主义本质论（1992 年南方谈话，高频必背）</strong>：“社会主义的本质，是<strong>解放生产力，发展生产力</strong>（生产力目标），<strong>消灭剥削，消除两极分化，最终达到共同富裕</strong>（价值目标）。”</li>
          <li>根本任务：<strong>解放和发展社会生产力</strong>（贫穷不是社会主义，发展太慢也不是社会主义）。</li>
        </ul>
      `
    },
    {
      id: 'mg-ch6-s2',
      title: '2. 社会主义初级阶段理论与党的基本路线',
      badge: '必考',
      html: `
        <ul>
          <li>初级阶段两层含义：第一，我国社会<strong>已经是社会主义社会</strong>（必须坚持而不能离开社会主义）；第二，我国的社会主义社会还处在<strong>初级阶段</strong>（必须从这个实际出发，而不能超越这个阶段）。</li>
          <li><strong>党在社会主义初级阶段的基本路线（十三大确立，核心“一个中心、两个基本点”）</strong>：
            <ul>
              <li>领导和团结全国各族人民，以<strong>经济建设为中心</strong>（兴国之要），坚持<strong>四项基本原则</strong>（立国之本、政治保证），坚持<strong>改革开放</strong>（强国之路、活力源泉），自力更生，艰苦创业，为把我国建设成为富强、民主、文明（后扩展为和谐、美丽）的社会主义现代化国家而奋斗。</li>
            </ul>
          </li>
        </ul>
      `
    },
    {
      id: 'mg-ch6-s3',
      title: '3. 改革开放、社会主义市场经济、“三步走”与“一国两制”',
      badge: '重点',
      html: `
        <ul>
          <li>改革的性质：改革是中国的<strong>第二次革命</strong>，是<strong>社会主义制度的自我完善和发展</strong>（不是改弦易辙）。</li>
          <li><strong>“三个有利于”判断标准</strong>：是否有利于发展社会主义社会的<strong>生产力</strong>、是否有利于增强社会主义国家的<strong>综合国力</strong>、是否有利于提高人民的<strong>生活水平</strong>。</li>
          <li><strong>社会主义市场经济理论</strong>：计划经济不等于社会主义，市场经济不等于资本主义；<strong>计划和市场都是经济手段</strong>；社会主义市场经济是同社会主义基本制度结合在一起的。</li>
          <li>“三步走”战略：第一步 1990 年解决<strong>温饱</strong>；第二步 20 世纪末达到<strong>小康</strong>；第三步 21 世纪中叶基本实现现代化，达到中等发达国家水平。</li>
          <li>“和平统一、一国两制”：<strong>坚持一个中国</strong>是核心和前提；两制并存（主体是社会主义，港/澳/台保持资本主义制度长期不变）；高度自治。</li>
        </ul>
      `
    }
  ],
  7: [
    {
      id: 'mg-ch7-s1',
      title: '1. “三个代表”重要思想的核心观点与基本问题',
      badge: '必考',
      html: `
        <ul>
          <li>回答的基本问题：进一步回答了什么是社会主义、怎样建设社会主义的问题，创造性地回答了<strong>建设什么样的党、怎样建设党</strong>的问题。</li>
          <li><strong>核心观点（三个代表）</strong>：中国共产党必须始终代表<strong>中国先进生产力的发展要求</strong>、始终代表<strong>中国先进文化的前进方向</strong>、始终代表<strong>中国最广大人民的根本利益</strong>（三者是统一的整体，<strong>发展先进生产力是基础，人民群众是创造者，根本利益是出发点和归宿</strong>）。</li>
          <li>贯彻要求（高频选择）：关键在坚持<strong>与时俱进</strong>，核心在坚持<strong>党的先进性</strong>，本质在坚持<strong>执政为民</strong>。</li>
        </ul>
      `
    },
    {
      id: 'mg-ch7-s2',
      title: '2. 主要内容与历史地位',
      badge: '重点',
      html: `
        <ul>
          <li><strong>发展是党执政兴国的第一要务</strong>。</li>
          <li>建立<strong>社会主义市场经济体制</strong>：确立<strong>公有制为主体、多种所有制经济共同发展</strong>的基本经济制度，以及<strong>按劳分配为主体、多种分配方式并存</strong>的分配制度。</li>
          <li><strong>全面建设小康社会</strong>（十六大提出），推动社会主义物质文明、政治文明、精神文明协调发展；实施“<strong>引进来</strong>”和“<strong>走出去</strong>”相结合的对外开放战略（2001 年加入 WTO）。</li>
          <li>推进<strong>党的建设新的伟大工程</strong>：坚持把<strong>党的思想政治建设摆在首位</strong>，确立“两个先锋队”性质定位（中国工人阶级的先锋队，同时是中国人民和中华民族的先锋队）。</li>
        </ul>
      `
    }
  ],
  8: [
    {
      id: 'mg-ch8-s1',
      title: '1. 科学发展观的科学内涵（四句话必背）',
      badge: '必考',
      html: `
        <ul>
          <li>回答的基本问题：深刻认识和回答了<strong>新形势下实现什么样的发展、怎样发展</strong>等重大问题。</li>
          <li><strong>科学内涵（选择与简答绝对高频）</strong>：
            <ol>
              <li><strong>第一要义是推动经济社会发展</strong>（发展是硬道理，必须坚持把发展作为党执政兴国的第一要务）；</li>
              <li><strong>核心立场是以人为本</strong>（体现了马克思主义历史唯物论的基本原理和党全心全意为人民服务的根本宗旨，做到发展为了人民、发展依靠人民、发展成果由人民共享）；</li>
              <li><strong>基本要求是全面协调可持续</strong>（坚持经济、政治、文化、社会、生态文明建设“<strong>五位一体</strong>”全面推进）；</li>
              <li><strong>根本方法是统筹兼顾</strong>（正确认识和妥善处理城乡、区域、经济社会、人与自然、国内发展与对外开放等重大关系）。</li>
            </ol>
          </li>
        </ul>
      `
    },
    {
      id: 'mg-ch8-s2',
      title: '2. 科学发展观的主要内容与历史地位',
      badge: '重点',
      html: `
        <ul>
          <li>经济建设：<strong>加快转变经济发展方式</strong>（推动经济持续健康发展的主线），推动经济结构战略性调整，实施创新驱动发展战略。</li>
          <li>政治建设：发展社会主义民主政治，坚持<strong>党的领导、人民当家作主、依法治国有机统一</strong>（社会主义民主政治的本质和核心是<strong>人民当家作主</strong>）。</li>
          <li>文化建设：推进<strong>社会主义文化强国建设</strong>，建设<strong>社会主义核心价值体系</strong>（兴国之魂，决定着中国特色社会主义发展方向）。</li>
          <li>社会建设：<strong>构建社会主义和谐社会</strong>（总要求：<strong>民主法治、公平正义、诚信友爱、充满活力、安定有序、人与自然和谐相处</strong>）。</li>
          <li>生态文明建设：树立<strong>尊重自然、顺应自然、保护自然</strong>的生态文明理念，坚持节约资源和保护环境的基本国策。</li>
          <li>党的建设：加强党的<strong>执政能力建设、先进性和纯洁性建设</strong>。</li>
        </ul>
      `
    }
  ],
  9: [
    {
      id: 'mg-ch9-s1',
      title: '1. 坚持“两个结合”与“六个必须坚持”',
      badge: '必考',
      html: `
        <ul>
          <li><strong>“两个结合”</strong>：坚持把马克思主义基本原理同<strong>中国具体实际相结合</strong>、同<strong>中华优秀传统文化相结合</strong>。第二个结合是又一次的思想解放，让我们能够在更广阔的文化空间中充分运用中华优秀传统文化的宝贵资源。</li>
          <li><strong>“六个必须坚持”（习近平新时代中国特色社会主义思想的世界观和方法论，大题万能踩分点）</strong>：
            <ol>
              <li>必须坚持<strong>人民至上</strong>（根本价值立场）；</li>
              <li>必须坚持<strong>自信自立</strong>（内在精神特质）；</li>
              <li>必须坚持<strong>守正创新</strong>（鲜明理论品格）；</li>
              <li>必须坚持<strong>问题导向</strong>（重要实践要求）；</li>
              <li>必须坚持<strong>系统观念</strong>（基础性思想和工作方法）；</li>
              <li>必须坚持<strong>胸怀天下</strong>（中国共产党人的世界眼光）。</li>
            </ol>
          </li>
        </ul>
      `
    },
    {
      id: 'mg-ch9-s2',
      title: '2. 坚定“四个自信”与新时代青年使命',
      badge: '重点',
      html: `
        <ul>
          <li>坚定中国特色社会主义<strong>道路自信、理论自信、制度自信、文化自信</strong>（其中<strong>文化自信</strong>是更基础、更广泛、更深厚的自信，是一个国家、一个民族发展中最基本、最深沉、最持久的力量）。</li>
          <li>青年担当（论述/材料分析结尾模板）：立志做<strong>有理想、敢担当、能吃苦、肯奋斗</strong>的新时代好青年，在全面建设社会主义现代化国家、以中国式现代化全面推进中华民族伟大复兴的火热实践中绽放绚丽之花。</li>
        </ul>
      `
    }
  ]
};

const data = JSON.parse(fs.readFileSync(MAOGAI_PATH, 'utf8'));
let totalSec = 0;
data.chapters = data.chapters.map((ch) => {
  const secs = MAOGAI_SECTIONS_BY_CH[ch.ch] || [];
  totalSec += secs.length;
  return {
    ...ch,
    studySections: secs
  };
});

data.meta.studyGuideNotice =
  '本课知识点结合 2023 版教材考纲与名师（徐涛老师冲刺背诵笔记脉络）高频考点整理，对主客观题均有直接帮助。点击底部「🙈 重点全隐」可将全部加粗核心词转为挖空自测，点击任意灰块逐个揭晓，并用「🎯 筛选遗漏」专攻未背熟考点。';
data.meta.tabLabels = {
  ...(data.meta.tabLabels || {}),
  chapters: '知识点精读'
};

fs.writeFileSync(MAOGAI_PATH, JSON.stringify(data, null, 2) + '\n', 'utf8');
console.log(`Updated maogai.json: added ${totalSec} Xu-Tao style studySections across ${data.chapters.length} chapters.`);
