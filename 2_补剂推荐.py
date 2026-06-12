
import streamlit as st
import sys,os
sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database import load_profile,save_chat,load_chat,clear_chat
from ai_engine import chat_with_ollama,check_ollama_status
from supplement_data import SUPPLEMENTS,get_goal_stack,get_supplement_info

st.set_page_config(page_title="补剂推荐",page_icon="💊",layout="wide")
st.markdown("""
<style>
@import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@700&family=Noto+Sans+SC:wght@400;500&display=swap');
html,body,[class*="css"]{font-family:'Noto Sans SC',sans-serif;}
input,textarea{color:#e8eaf0 !important;caret-color:#00f5a0 !important;}
label,.stTextInput label,.stSelectbox label,.stTextArea label{color:#c8d8e8 !important;font-size:14px !important;}
[data-baseweb="menu"] li{color:#e8eaf0 !important;}
.stTabs [data-baseweb="tab"]{color:#8ca0b8 !important;}
.stTabs [aria-selected="true"]{color:#00f5a0 !important;border-bottom:2px solid #00f5a0 !important;}
.page-title{font-family:'Rajdhani',sans-serif;font-size:40px;font-weight:700;background:linear-gradient(90deg,#00f5a0,#00d9f5);-webkit-background-clip:text;-webkit-text-fill-color:transparent;}
.supp-card{background:#1a2235;border:1px solid #2a3a55;border-radius:14px;padding:18px;margin-bottom:12px;}
.supp-name{font-family:'Rajdhani',sans-serif;font-size:20px;color:#00f5a0;font-weight:700;}
.supp-cat{font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#4a6080;margin-bottom:8px;}
.supp-tag{display:inline-block;background:rgba(0,245,160,0.12);border:1px solid rgba(0,245,160,0.25);border-radius:20px;padding:2px 10px;font-size:12px;color:#00f5a0;margin:2px;}
.warn-tag{background:rgba(255,165,0,0.12);border-color:rgba(255,165,0,0.3);color:#ffa500;}
.chat-user{background:#1e2d42;border:1px solid #2a3a55;border-radius:12px;padding:12px 16px;margin:8px 0;color:#e8eaf0;font-size:14px;}
.chat-ai{background:#162032;border:1px solid #1e4a3a;border-radius:12px;padding:14px 18px;margin:8px 0;color:#e8eaf0;font-size:14px;line-height:1.9;}
hr{border-color:#2a3a55;}
</style>
""", unsafe_allow_html=True)

st.markdown('<div class="page-title">💊 补剂推荐</div>', unsafe_allow_html=True)
st.markdown('<p>基于你的体质和目标，获取个性化补剂方案</p>', unsafe_allow_html=True)

profile=load_profile(); ollama_ok=check_ollama_status(); MODULE="supplement"
if "supplement_messages" not in st.session_state:
    st.session_state.supplement_messages=load_chat(MODULE)
if not profile: st.warning("⚠️ 请先在「用户档案」填写个人信息")
if not ollama_ok: st.error("❌ AI 服务未启动，请打开新终端运行 `ollama serve` 后刷新")

tab_plan,tab_chat,tab_wiki=st.tabs(["🎯 个性化方案","🤖 AI营养师对话（点这里）","📚 补剂百科"])

with tab_plan:
    if profile:
        goal=profile.get("goal","健康维持"); stack=get_goal_stack(goal)
        st.markdown(f'<div style="background:#1a2235;border:1px solid #2a3a55;border-radius:12px;padding:16px 24px;margin-bottom:24px;"><span style="color:#8ca0b8;font-size:13px;">基于目标：</span><span style="font-family:Rajdhani,sans-serif;font-size:18px;color:#00f5a0;font-weight:700;margin:0 12px;">{goal}</span><span style="color:#8ca0b8;font-size:13px;">{stack["description"]}</span></div>', unsafe_allow_html=True)
        st.markdown('<p style="font-weight:700;color:#e8eaf0;">🎯 核心推荐补剂</p>', unsafe_allow_html=True)
        cols=st.columns(3)
        for i,name in enumerate(stack["core"]):
            info=get_supplement_info(name)
            with cols[i%3]:
                btags="".join([f'<span class="supp-tag">{b}</span>' for b in info.get("benefits",[])])
                ctags="".join([f'<span class="supp-tag warn-tag">⚠ {c}</span>' for c in info.get("cautions",[])])
                st.markdown(f'<div class="supp-card"><div style="font-size:28px">{info.get("emoji","💊")}</div><div class="supp-name">{name}</div><div class="supp-cat">{info.get("category","")}</div><div style="color:#00f5a0;font-size:13px">{"⭐"*info.get("science_rating",3)} 科学评级</div><div style="margin:8px 0">{btags}</div><div style="font-size:12px;color:#8ca0b8;margin-top:8px;">🕐 {info.get("timing","")}<br>📏 {info.get("dosage","")}</div><div style="margin-top:8px">{ctags}</div></div>', unsafe_allow_html=True)
        st.markdown('<p style="font-weight:700;color:#e8eaf0;margin-top:16px;">➕ 进阶补剂（可选）</p>', unsafe_allow_html=True)
        acols=st.columns(3)
        for i,name in enumerate(stack["advanced"]):
            info=get_supplement_info(name)
            with acols[i%3]:
                st.markdown(f'<div class="supp-card" style="opacity:0.8"><div style="font-size:22px">{info.get("emoji","💊")}</div><div class="supp-name" style="font-size:16px">{name}</div><div class="supp-cat">{info.get("category","")}</div><div style="font-size:12px;color:#8ca0b8;margin-top:6px;">{info.get("timing","")}<br>{info.get("dosage","")}</div></div>', unsafe_allow_html=True)
    else:
        st.info("请先填写用户档案")

with tab_chat:
    st.markdown('<p style="font-weight:700;color:#e8eaf0;">快速提问</p>', unsafe_allow_html=True)
    quick_qs=["我应该补充什么蛋白粉？","肌酸怎么使用最有效？","减脂期间需要哪些补剂？","维生素D怎么补充？","乳糖不耐受怎么补蛋白质？"]
    qcols=st.columns(5)
    for i,q in enumerate(quick_qs):
        with qcols[i]:
            if st.button(q,key=f"sq{i}",use_container_width=True):
                if not ollama_ok: st.error("AI未启动")
                else:
                    st.session_state.supplement_messages.append({"role":"user","content":q})
                    save_chat(MODULE,"user",q)
                    with st.spinner("思考中..."): reply=chat_with_ollama(st.session_state.supplement_messages,MODULE,profile)
                    st.session_state.supplement_messages.append({"role":"assistant","content":reply})
                    save_chat(MODULE,"assistant",reply); st.rerun()
    st.markdown("---")
    if st.session_state.supplement_messages:
        for msg in st.session_state.supplement_messages:
            cls="chat-user" if msg["role"]=="user" else "chat-ai"
            icon="🙋" if msg["role"]=="user" else "🤖"
            st.markdown(f'<div class="{cls}">{icon} {msg["content"]}</div>', unsafe_allow_html=True)
    else:
        st.markdown('<p style="color:#4a6080;text-align:center;padding:40px;">点击快速提问或在下方输入问题开始对话</p>', unsafe_allow_html=True)
    st.markdown("---")
    user_input=st.text_input("向AI营养师提问...",placeholder="例如：我75kg想增肌，应该补充哪些补剂？",key="supp_input")
    b1,b2=st.columns([4,1])
    with b1:
        if st.button("发送",key="supp_send",use_container_width=True,type="primary"):
            if not ollama_ok: st.error("AI未启动")
            elif user_input.strip():
                st.session_state.supplement_messages.append({"role":"user","content":user_input})
                save_chat(MODULE,"user",user_input)
                with st.spinner("思考中..."): reply=chat_with_ollama(st.session_state.supplement_messages,MODULE,profile)
                st.session_state.supplement_messages.append({"role":"assistant","content":reply})
                save_chat(MODULE,"assistant",reply); st.rerun()
    with b2:
        if st.button("🗑 清空",key="supp_clear",use_container_width=True):
            clear_chat(MODULE); st.session_state.supplement_messages=[]; st.rerun()

with tab_wiki:
    selected=st.selectbox("选择补剂查看详情",list(SUPPLEMENTS.keys()),key="wiki_sel")
    if selected:
        info=get_supplement_info(selected)
        cl,cr=st.columns(2)
        with cl:
            st.markdown(f'<p style="font-size:22px;color:#00f5a0;font-weight:700;">{info.get("emoji","")} {selected}</p>', unsafe_allow_html=True)
            for label,val in [("分类",info.get("category","")),("科学评级","⭐"*info.get("science_rating",3)),("功效",", ".join(info.get("benefits",[]))),("服用时机",info.get("timing","")),("推荐剂量",info.get("dosage",""))]:
                st.markdown(f'<p><span style="color:#8ca0b8;">{label}：</span>{val}</p>', unsafe_allow_html=True)
        with cr:
            st.markdown(f'<p><span style="color:#8ca0b8;">适合目标：</span>{", ".join(info.get("suitable_for",[]))}</p>', unsafe_allow_html=True)
            for c in info.get("cautions",[]): st.warning(f"⚠️ {c}")
