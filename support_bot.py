import asyncio
import os

from aiogram import Bot, Dispatcher, F
from aiogram.filters import CommandObject, CommandStart
from aiogram.types import Message, ReplyKeyboardRemove
from dotenv import load_dotenv

load_dotenv()

SUPPORT_BOT_TOKEN = os.environ["SUPPORT_BOT_TOKEN"]
ADMIN_CHAT_ID = int(os.environ["ADMIN_CHAT_ID"])

PLANS = {
    "start": "Start (0 ₽ / 3 дня)",
    "pro": "Pro (990 ₽ / мес)",
    "business": "Business (1 990 ₽ / мес)",
    "vip": "VIP «Под ключ» (5 990 ₽)",
    "faq": "Вопрос из раздела FAQ",
}

bot = Bot(token=SUPPORT_BOT_TOKEN)
dp = Dispatcher()
selected_plan: dict[int, str] = {}
msg_to_client: dict[int, int] = {}

@dp.message(F.chat.type == "private", CommandStart())
async def cmd_start(message: Message, command: CommandObject) -> None:
    uid = message.from_user.id
    plan_key = (command.args or "").strip().lower()
    if plan_key in PLANS:
        selected_plan[uid] = PLANS[plan_key]
        plan_line = f"Выбранный раздел: {PLANS[plan_key]}.\n"
    else:
        plan_line = ""

    await message.answer(
        f"Здравствуйте! Это приём заявок AXIUMBOT.\n{plan_line}"
        "Отправьте текст заявки (если он уже подставился в поле ввода — просто нажмите «Отправить»).",
        reply_markup=ReplyKeyboardRemove(),
    )

@dp.message(F.chat.type == "private", F.text)
async def forward_lead(message: Message) -> None:
    uid = message.from_user.id
    username = f"@{message.from_user.username}" if message.from_user.username else f"id:{uid}"
    plan = selected_plan.get(uid, "Из текста заявки")
    text = message.text.strip()

    try:
        sent = await bot.send_message(
            ADMIN_CHAT_ID,
            f"Сообщение от клиента — AXIUMBOT\nРаздел/тариф: {plan}\nОт: {username}\n\n{text}",
        )
        msg_to_client[sent.message_id] = uid
        await message.answer(
            "Сообщение передано команде AXIUMBOT. Ответим вам прямо здесь.",
            reply_markup=ReplyKeyboardRemove(),
        )
    except Exception as exc:
        print(f"[ERROR] {exc!r}")
        await message.answer("Ошибка пересылки в группу администраторов.", reply_markup=ReplyKeyboardRemove())

@dp.message(F.chat.id == ADMIN_CHAT_ID, F.reply_to_message, F.text)
async def reply_to_client(message: Message) -> None:
    client_id = msg_to_client.get(message.reply_to_message.message_id)
    if not client_id:
        return
    try:
        await bot.send_message(client_id, message.text.strip())
    except Exception as exc:
        await message.reply(f"Не удалось доставить клиенту: {exc}")

async def main() -> None:
    await dp.start_polling(bot)

if __name__ == "__main__":
    asyncio.run(main())
