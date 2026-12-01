import {atLeast,judge, type Journey, type NodeId} from './story.ts';
import type {Area} from './worldMap';
export type Inquiry={id:string;title:string;unlock:NodeId;gate:NodeId;question:string;clues:{id:string;name:string;area:Area;lines:string[]}[];answers:{id:string;text:string;reply:string[]}[];proof:string[];proofOptions?:string[][];answer:string;reveal:string[];decisions:{id:string;text:string;lines:string[]}[]};
export const INQUIRIES:Inquiry[]=[
  {
    "id": "lamp",
    "title": "灯亮过的那十七分钟",
    "unlock": "N01",
    "gate": "N02",
    "question": "灯亮的那会儿，阿沅听见了谁？这能说明闻舟回来过吗？",
    "clues": [
      {
        "id": "door",
        "name": "门边的两行记录",
        "area": "hub",
        "lines": [
          "门边记录：18:07展示照明启动，18:24自动结束；执行账号为旧账号“舟”，右上角标着“定时”。“样本观察”一栏空着。",
          "阿沅：我刚才就抄了那个舟字。",
          "纸的右上角折着，你把整张展开。"
        ]
      },
      {
        "id": "cart",
        "name": "小渡的推车路线",
        "area": "culture",
        "lines": [
          "推车签收：18:31，本轮保存株送到培养室，比展示灯结束晚七分钟。小渡此前推过一趟空架子。",
          "小渡：第一趟空的。",
          "阿沅把自己记的时间翻出来，往后退了一页。"
        ]
      },
      {
        "id": "program",
        "name": "旧定时程序的页脚",
        "area": "hub",
        "lines": [
          "旧预约表设定每周18:07到18:24自动试亮展示照明，账号沿用闻舟。程序只管灯，不启动样本观察。",
          "乔禾（语音）：这条是我没清，明天的日期我改了三遍，下面折着的旧预约就一直没打开，我把整页发你，别只收那张截图。",
          "文件页脚上还有手写的试灯备注。"
        ]
      },
      {
        "id": "voice",
        "name": "阿沅记得的那句话",
        "area": "culture",
        "lines": [
          "小渡18:07推空架子到观测厅门外，看见灯亮，就喊“亮了！里面有人吗？”门没有打开。他推车离开，18:31再送来本轮保存株。",
          "小渡：我在门外。",
          "阿沅指着自己当时站的玻璃另一侧：我听见“亮了”，就给记成里面在报。"
        ]
      }
    ],
    "answers": [
      {
        "id": "return",
        "text": "旧账号亮过，说明闻舟回来观察了本轮样本。",
        "reply": [
          "阿沅：我刚才也这么猜。",
          "序白：人呢？",
          "账号和灯光都在纸上，进屋的人与样本观察仍没有对应记录。"
        ]
      },
      {
        "id": "timer",
        "text": "程序试灯，小渡在门外喊“亮了”，阿沅把它听成屋内报告；这还证明不了闻舟回来过。",
        "reply": []
      },
      {
        "id": "fraud",
        "text": "有人故意用闻舟的名字伪造了一次成功观察。",
        "reply": [
          "序白：哪条写了？",
          "纸上能对上试灯时间，喊话的位置也可以查。现在没有材料说明有人伪造观察。"
        ]
      }
    ],
    "proof": [
      "program",
      "voice"
    ],
    "proofOptions": [
      [
        "door",
        "voice"
      ]
    ],
    "answer": "timer",
    "reveal": [
      "阿沅把“屋内报告”圈掉，重新画了小渡站的位置。",
      "阿沅：灯是自己亮的，你在外头喊，我就给凑一块了。",
      "小渡：你隔着玻璃。",
      "乔禾传来新表，旧预约已经停掉，执行联系人换成了当班确认。阿沅把照片从纸堆里重新找出来。"
    ],
    "decisions": [
      {
        "id": "desk",
        "text": "先把纸留在交班台，陪阿沅把那句改掉。",
        "lines": [
          "阿沅：等我一下。",
          "他拉着小渡重新走了一遍推车路线，回来把那行字划掉，两张原单仍夹在旁边。",
          "小渡把车推离桌脚，给你让路。"
        ]
      },
      {
        "id": "notice",
        "text": "先给等候的人发说明，阿沅的笔记回来再改。",
        "lines": [
          "乔禾发出说明：这次是旧预约试灯，本轮样本尚未到观察阶段。",
          "阿沅：你们先说了啊。",
          "他把本子翻回那页，坐在接收台旁没出声。"
        ]
      }
    ]
  },
  {
    "id": "paper",
    "title": "缺掉的右半页",
    "unlock": "N10",
    "gate": "N11",
    "question": "右半页谁拿的？那页原来写的是什么？",
    "clues": [
      {
        "id": "carbon",
        "name": "载体库的复写底页",
        "area": "archive",
        "lines": [
          "载体库的复写底页透着两处字：旧构建目录、观摩名单回执。正面另画着一截椅子撑杆。撕口到横线为止。",
          "砾工：我拿它垫过。",
          "他把纸翻面，给你看还没擦掉的尺寸。"
        ]
      },
      {
        "id": "envelope",
        "name": "浅湾留下的半个封套",
        "area": "gel",
        "lines": [
          "浅湾的封套合拢后露出旧阳性参考的图像编号，编号完整。封套口有铅笔字：索引另存，别与来访名单一起挂。",
          "阿沅：这字乔禾的。",
          "他把那个“挂”字也抄在页角。"
        ]
      },
      {
        "id": "qiao",
        "name": "乔禾没有发出的名单",
        "area": "hub",
        "lines": [
          "乔禾发来右半页，联系人和电话被灰块遮住，页码仍可核对。",
          "乔禾（语音）：我收的，想等名单上的人答应再挂，收完你们来问，我就说是旧名单，后来你们开始找，我知道你们在找这张。",
          "阿沅：你一直知道。"
        ]
      },
      {
        "id": "stub",
        "name": "登记册里的页码",
        "area": "archive",
        "lines": [
          "登记册写着“构建索引及观摩名单”。右侧是名单，实验结果有另一条索引，不与名单合档。",
          "序白：两件。",
          "砾工把图像编号、封套和页码摆开，各自留着入口。"
        ]
      }
    ],
    "answers": [
      {
        "id": "result",
        "text": "闻舟撕掉了失败结果，乔禾把它藏着。",
        "reply": [
          "乔禾（语音）：你先看页名行不行。",
          "取回的是名单，实验图像的索引另有登记。联系人遮着的部分不能据此猜成结果。"
        ]
      },
      {
        "id": "private",
        "text": "乔禾收起名单却没说明，照片结果要沿另一个索引继续查。",
        "reply": []
      },
      {
        "id": "accident",
        "text": "只是砾工修椅子拿了纸，乔禾没有隐瞒。",
        "reply": [
          "砾工：我拿的底页。",
          "乔禾已承认后来没有说明取页经过，她发回的半页也能对上登记。"
        ]
      }
    ],
    "proof": [
      "qiao",
      "stub"
    ],
    "proofOptions": [
      [
        "qiao",
        "envelope"
      ]
    ],
    "answer": "private",
    "reveal": [
      "阿沅：我找这么久，你就一直等明天过去？",
      "乔禾的输入提示闪了一阵，发来两张新目录：公开版与联系人存档。",
      "砾工把自己的垫纸抽回去：撑杆尺寸还在背面，别给我收走。",
      "阿沅把空封套递给他。"
    ],
    "decisions": [
      {
        "id": "private",
        "text": "只公开页名、页码和存档位置，联系人继续遮住。",
        "lines": [
          "乔禾发出说明，阿沅看着送达的标记，才接收公开版。",
          "有人在通讯里问名单上还有谁。",
          "乔禾：等我问本人。"
        ]
      },
      {
        "id": "room",
        "text": "请乔禾在通讯里讲清取页经过，联系人仍遮住。",
        "lines": [
          "乔禾的语音从取页讲到后来没说，半途停了一次。",
          "阿沅：我听着。",
          "录音继续，公开版仍盖着联系人那一栏。"
        ]
      }
    ]
  },
  {
    "id": "queue",
    "title": "被划掉的复核时段",
    "unlock": "M41",
    "gate": "N21",
    "question": "袋子拆开了，原来的时段还能回来吗？今晚先做哪一份？",
    "clues": [
      {
        "id": "scope",
        "name": "序白留下的暂停单",
        "area": "copy",
        "lines": [
          "暂停单圈了整包。序白发过“整袋先停”，看到“先问登记人”的回复后，仍贴上封条，没有打开追加登记那页。",
          "序白：我停的。",
          "更正单已经收窄到相关异常批次，原预约却已释放。"
        ]
      },
      {
        "id": "call",
        "name": "乔禾发来的询问回执",
        "area": "hub",
        "lines": [
          "乔禾的回执写着“请先问登记人”，附件第二页写着她本人登记的独立材料。她没有在回复里直接写名字。",
          "乔禾（语音）：我以为她会点附件，我就发了这几个字，她那边封条已经贴上了，我问是不是整包都停才知道。",
          "序白把原回执与暂停单放在同一页。"
        ]
      },
      {
        "id": "slot",
        "name": "排期板背面的转让条",
        "area": "archive",
        "lines": [
          "时段转让条：原申请人序白；释放后，夜二班按排期确认接收。对方的确认早于材料恢复。",
          "砾工：人家排上了。",
          "序白的下班单夹在板后，“18点后离岗”被划掉，旧档复核改到夜里。"
        ]
      },
      {
        "id": "guard",
        "name": "序白的补核清单",
        "area": "copy",
        "lines": [
          "序白的新清单先列本轮必须用的材料，余下旧档另排。她没有给整袋统一盖章。",
          "序白：晚上补。",
          "小渡在接收条背面写下合照时要叫她两次。"
        ]
      }
    ],
    "answers": [
      {
        "id": "take",
        "text": "叫夜二班退出来，把原时段还回来。",
        "reply": [
          "砾工：凭什么。",
          "夜二班在时段释放后才排进来，按规则已经接收。材料恢复不改对方已确认的安排。"
        ]
      },
      {
        "id": "chain",
        "text": "暂停范围和联络出了岔子，时段已经接走；现在先交清本轮要用的，旧档另排。",
        "reply": []
      },
      {
        "id": "qiao",
        "text": "乔禾没交任何登记，序白暂停整包没有问题。",
        "reply": [
          "登记已经在附件里。序白看过回复，没开第二页就贴了封条。",
          "序白：别替我改。"
        ]
      }
    ],
    "proof": [
      "scope",
      "slot"
    ],
    "proofOptions": [
      [
        "scope",
        "call"
      ]
    ],
    "answer": "chain",
    "reveal": [
      "乔禾补上直接联系登记人的号码，序白当场拨通。",
      "阿沅：我们先去？",
      "序白把当前要用的那几份推过来，剩下的夹回自己的清单。",
      "她又划掉一条原来的离岗安排。"
    ],
    "decisions": [
      {
        "id": "ask",
        "text": "先补清联系人，把当前需要的材料带走。",
        "lines": [
          "序白逐项核完本轮材料，把签过的交接给你。",
          "阿沅：最后回来叫你。",
          "她把未完成的旧档留在手边。"
        ]
      },
      {
        "id": "wait",
        "text": "陪序白把暂停单交清，再去工坊。",
        "lines": [
          "阿沅先向砾工发消息，说你会晚一点到。",
          "序白：还有这张。",
          "你等她交完暂停单，才拿起自己的袋子。"
        ]
      }
    ]
  },
  {
    "id": "draft",
    "title": "收不到的撤回通知",
    "unlock": "M52",
    "gate": "N32",
    "question": "原稿已经改了，老师手里的为什么还是“成功表达”？",
    "clues": [
      {
        "id": "sent",
        "name": "阿沅的原始发送页",
        "area": "build",
        "lines": [
          "原始发送时间在连接练习期间。正文写着新构建已成功、明天可以展示GFP表达。此时连接尚未完成，表达没有结果。",
          "阿沅：我想等你做完就能用。",
          "他的手悬在关闭键上，最后把窗口留着。"
        ]
      },
      {
        "id": "forward",
        "name": "乔禾转出的屏幕截图",
        "area": "hub",
        "lines": [
          "乔禾发给老师的是截图，另加“按这个排”。后来的原链接已经改过，聊天里的截图仍保留旧字。",
          "乔禾（语音）：这行我加的，别给它截掉，我得跟她说我也拿它排了人。",
          "截图下面有老师的接收回执。"
        ]
      },
      {
        "id": "teacher",
        "name": "老师的第二条回信",
        "area": "hub",
        "lines": [
          "老师回复：这已经是第二次改了。附图是一摞分组页，每组第一项仍写绿色表达演示。",
          "乔禾把课表中的主讲栏删空，开场改为更正。",
          "阿沅把发出去的版本号重新抄了一遍。"
        ]
      },
      {
        "id": "list",
        "name": "工坊的接收清单",
        "area": "copy",
        "lines": [
          "接收清单列着乔禾、带队老师、拿到打印页的志愿者。链接、截图、纸件分别有接收回执。",
          "阿沅：我就发她了。",
          "砾工：接着找。"
        ]
      }
    ],
    "answers": [
      {
        "id": "link",
        "text": "等老师刷新链接就行。",
        "reply": [
          "乔禾（语音）：她看的是截图，志愿者拿的是纸。",
          "需要把同一版更正送到这些接收者手里。"
        ]
      },
      {
        "id": "chain",
        "text": "截图与纸件还在用旧版，要按接收清单逐一送回更正。",
        "reply": []
      },
      {
        "id": "yuan",
        "text": "全部由阿沅认错，乔禾的安排照旧。",
        "reply": [
          "乔禾（语音）：按这个排是我写的，我那行也在。",
          "两人分别需要说明早发稿与使用未核清内容排人的经过。"
        ]
      }
    ],
    "proof": [
      "forward",
      "list"
    ],
    "proofOptions": [
      [
        "forward",
        "teacher"
      ]
    ],
    "answer": "chain",
    "reveal": [
      "阿沅读完更正，重录了一遍，发出。",
      "乔禾接着发安排变更，请老师替换打印页。",
      "老师过了一会儿才回：收到，我再去找一次志愿者。",
      "阿沅把手机扣下，两秒后又翻回来看。"
    ],
    "decisions": [
      {
        "id": "together",
        "text": "两个人接着读，各自说自己那部分。",
        "lines": [
          "阿沅先念早发稿，乔禾的语音随后接上。",
          "阿沅：她回了。",
          "两条说明留在同一份更正页下面。"
        ]
      },
      {
        "id": "separate",
        "text": "分别发送两人的说明，附同一个版本。",
        "lines": [
          "阿沅发原稿说明，乔禾发分组变更，页眉是同一版号。",
          "乔禾：我再对一遍收件人。",
          "阿沅把平板靠到一边，等她对完。"
        ]
      }
    ]
  },
  {
    "id": "host",
    "title": "三张用途不同的单子",
    "unlock": "N40",
    "gate": "N41",
    "question": "构建、旧用途和本轮表达，这三张单各写到了哪一步？",
    "clues": [
      {
        "id": "construct",
        "name": "一号候选的构建核查页",
        "area": "archive",
        "lines": [
          "教学档案中，一号候选的目标插入与关键连接区符合题设。旧暗样本另有构建保存登记，编号不同。",
          "砾工：两张分开。",
          "他把新旧两份的袋号都露在外面。"
        ]
      },
      {
        "id": "purpose",
        "name": "小渡的原用途卡",
        "area": "passage",
        "lines": [
          "旧用途卡写着构建保存，题设内可用于保存和扩增已核查构建，未承诺完成绿色表达。",
          "小渡：这张放回？",
          "阿沅把“待丢弃”标签摘到一边，叫他先等你看完。"
        ]
      },
      {
        "id": "transfer",
        "name": "本轮表达交接页",
        "area": "passage",
        "lines": [
          "本轮T7表达任务的交接页，写明已核查构建转入相应表达宿主，谁交、谁收各有签名。本次观察还没有启动，结果格空着。",
          "序白（通讯）：这格等观察。",
          "小渡沿着空白格画了一条短线，又擦掉。"
        ]
      },
      {
        "id": "yuan",
        "name": "阿沅写给自己的追问",
        "area": "culture",
        "lines": [
          "阿沅最早那页写着：哪一份，拿来做什么，做到了哪儿。中间那句被他自己划过去过。",
          "小渡：不亮就换？",
          "序白（通讯）：得查条件。",
          "她在资料里指回本题设缺失的宿主交接，没有把它写成现实里所有暗样本的唯一原因。"
        ]
      }
    ],
    "answers": [
      {
        "id": "allwrong",
        "text": "没看见绿，说明前面的构建全错了。",
        "reply": [
          "砾工把构建核查页推回来，题设内的结果已经写在上面。",
          "后续条件与观察需要继续看，不能用暗图抹掉已取得的结果。"
        ]
      },
      {
        "id": "stages",
        "text": "三件事各留一页：构建核查、表达交接、本次观察；旧材料按原用途放回。",
        "reply": []
      },
      {
        "id": "guarantee",
        "text": "宿主换对了，就能先写表达成功。",
        "reply": [
          "小渡指着尚未填字的观察格。",
          "序白（通讯）：等观察。"
        ]
      }
    ],
    "proof": [
      "construct",
      "transfer"
    ],
    "proofOptions": [
      [
        "purpose",
        "transfer"
      ]
    ],
    "answer": "stages",
    "reveal": [
      "阿沅把线连到观察那格，笔停住。",
      "小渡：后面呢？",
      "阿沅：看完填。",
      "旧卡和本轮的新交接分开放在架上，闻舟把自己不能确认的那格圈了出来。"
    ],
    "decisions": [
      {
        "id": "keep",
        "text": "旧用途卡留在原档，本轮另接新记录。",
        "lines": [
          "小渡把旧卡放回原架，拿另一张单去送本轮材料。",
          "阿沅：号别换。",
          "他把两个编号分别抄在各自页上。"
        ]
      },
      {
        "id": "compare",
        "text": "做一张对照页，让来访者看两份材料分别做什么。",
        "lines": [
          "你排好两栏，各留编号和用途。",
          "砾工：用复印的。",
          "他把旧卡原件收回档案柜，给你一份副本。"
        ]
      }
    ]
  },
  {
    "id": "band",
    "title": "同一高度的第二条带",
    "unlock": "N50",
    "gate": "N51",
    "question": "旁边参考泳道也有带，这张“身份已确认”的牌子还怎么写？",
    "clues": [
      {
        "id": "negative",
        "name": "被翻到背后的参考泳道",
        "area": "observatory",
        "lines": [
          "完整教学胶图中，空载体参考在相近高度也有一条带。它没有目标片段，不能因条带位置相近就获得目标身份。",
          "砾工：这个位置也有一条。",
          "阿沅伸到纸牌前的手停住，把牌翻到背面。"
        ]
      },
      {
        "id": "scale",
        "name": "胶图右边的标尺",
        "area": "observatory",
        "lines": [
          "标尺用于估计表观分子量。相近位置可以提供线索，单凭这一点不能确定一个特定蛋白的身份；需要相应的特异验证。",
          "序白（通讯）：位置没看错。",
          "她将两条带一并框出，留着待查的标记。"
        ]
      },
      {
        "id": "observation",
        "name": "等待启动的本次观察页",
        "area": "passage",
        "lines": [
          "本轮交接分列构建、宿主、荧光观察、蛋白条带身份。观察等待你启动，条带身份仍缺特异验证，旧照片另有日期。",
          "小渡：看见绿以后呢？",
          "序白（通讯）：填观察那格。",
          "另一格的待核标记仍在。"
        ]
      },
      {
        "id": "poster",
        "name": "乔禾准备撤下的展示标题",
        "area": "hub",
        "lines": [
          "标题原写“从构建到蛋白身份，全部验证完成”。乔禾把它删掉，发来空白版面。",
          "阿沅：字多放不下。",
          "宣传图的那一块随后被移走，空出一整栏。"
        ]
      }
    ],
    "answers": [
      {
        "id": "same",
        "text": "荧光加上相近位置的条带，就足以确定这条带是GFP。",
        "reply": [
          "序白（通讯）：参考也有。",
          "目前没有特异证据把这条带的身份认定为GFP，荧光观察与条带身份要分别记录。"
        ]
      },
      {
        "id": "nothing",
        "text": "条带还没认定，这轮构建和后面的荧光观察都作废。",
        "reply": [
          "砾工把构建那页又摆回桌上。",
          "它已有题设内的核查证据，本次荧光观察也会单独留下结果。"
        ]
      },
      {
        "id": "separate",
        "text": "保留构建和本次荧光观察，具体条带身份单列待核。",
        "reply": []
      }
    ],
    "proof": [
      "negative",
      "scale"
    ],
    "proofOptions": [
      [
        "negative",
        "observation"
      ]
    ],
    "answer": "separate",
    "reveal": [
      "乔禾把新标题排成两行，下面留出“条带身份待核”。",
      "阿沅：这块也给它？",
      "砾工：给。",
      "完整图和来源夹在旁边，操作灯还没开。"
    ],
    "decisions": [
      {
        "id": "question",
        "text": "把待核卡放入口，来的人先看见它。",
        "lines": [
          "你把问题卡摆到入口。",
          "乔禾：那就从这张讲。",
          "阿沅拿着构建那页，试着回答第一个问题。"
        ]
      },
      {
        "id": "route",
        "text": "沿材料走过的站点布展，问题留在相应位置。",
        "lines": [
          "你把卡片按材料经过的几站排好。",
          "小渡：这儿挡着了。",
          "砾工抬开支架，小渡重新沿路线走了一遍。"
        ]
      }
    ]
  }
];
export const inquiryForNode=(node:NodeId)=>INQUIRIES.find(q=>q.gate===node);
export const inquiryAvailable=(s:Journey,q:Inquiry)=>atLeast(s,q.unlock);
export const clueRead=(s:Journey,id:string,clue:string)=>s.flags['clue_'+id+'_'+clue]===true;
export function collectClue(s:Journey,id:string,clue:string):Journey{
 const q=INQUIRIES.find(q=>q.id===id),item=q?.clues.find(c=>c.id===clue);
 if(!q||!item||!inquiryAvailable(s,q)||s.area!==item.area)return s;
 return {...s,flags:{...s.flags,['clue_'+id+'_'+clue]:true}};
}
export function submitInquiry(s:Journey,id:string,answer:string,proof:string[]):Journey{
 const q=INQUIRIES.find(q=>q.id===id),a=q?.answers.find(a=>a.id===answer);
 if(!q||!a||!inquiryAvailable(s,q)||s.flags['solved_'+id]===true||proof.length!==2||new Set(proof).size!==2||proof.some(c=>!clueRead(s,id,c)))return s;
 const evidence=proof.map(id=>q.clues.find(c=>c.id===id)!.name).join('、');
 let next=judge(s,'inquiry_'+id,a.text,evidence);
 const correct=answer===q.answer&&[q.proof,...(q.proofOptions??[])].some(pair=>pair.every(c=>proof.includes(c)));
 next={...next,flags:{...next.flags,['attempt_'+id]:answer,['solved_'+id]:correct}};
 return next;
}
export function decideInquiry(s:Journey,id:string,decision:string):Journey{
 const q=INQUIRIES.find(q=>q.id===id);
 if(!q?.decisions.some(d=>d.id===decision)||s.flags['solved_'+id]!==true||s.flags['decision_'+id])return s;
 return {...s,flags:{...s.flags,['decision_'+id]:decision}};
}
