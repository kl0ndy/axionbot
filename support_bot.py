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
    "start": "Start (0 ₽ / 7 дней)",
    "pro": "Pro (990 ₽ / мес)",
    "business": "Business (1 990 ₽ / мес)",
    "vip": "VIP «Под ключ» (5 990 ₽)",
    "faq": "Вопрос из раздела FAQ",
}

bot = Bot(token=SUPPORT_BOT_TOKEN)
dp = Dispatcher()
selected_plan: dict[int, str] = {}


@dp.message(F.chat.type.in_({"group", "supergroup"}))
async def log_group_id(message: Message) -> None:
    print(f"[GROUP] title={message.chat.title!r} id={message.chat.id}")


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
        await bot.send_message(
            ADMIN_CHAT_ID,
            f"Новая заявка — AXIUMBOT\nРаздел/тариф: {plan}\nОт: {username}\n\n{text}",
        )
        print(f"[OK] Заявка от {username} отправлена в {ADMIN_CHAT_ID}")
        await message.answer(
            "Заявка принята и переслана команде AXIUMBOT. Скоро ответим вам здесь.",
            reply_markup=ReplyKeyboardRemove(),
        )
    except Exception as exc:
        print(f"[ERROR] Не удалось отправить в ADMIN_CHAT_ID={ADMIN_CHAT_ID}: {exc!r}")
        await message.answer(
            "Сообщение получено, но возникла ошибка пересылки в группу администраторов. "
            "Проверьте ID группы в терминале.",
            reply_markup=ReplyKeyboardRemove(),
        )


async def main() -> None:
    me = await bot.get_me()
    print(f"[START] @{me.username} | ADMIN_CHAT_ID={ADMIN_CHAT_ID}")
    await dp.start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())
