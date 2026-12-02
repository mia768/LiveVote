// Для нового опроса задайте новый id. Идентификаторы четырёх ответов фиксированы.
export const poll = {
  id: "weekend",
  question: "Как вы любите проводить выходные?",
  options: {
    nature: "На природе",
    home: "Дома за фильмом или книгой",
    friends: "Встречаюсь с друзьями",
    travel: "Отправляюсь в новые места",
  },
};

// Веб-конфигурация проекта LiveVote.
export const firebaseConfig = {
  apiKey: "AIzaSyAmtf7dgORV52I41iXEet4ePUUAtgR681Q",
  authDomain: "livevote-25091.firebaseapp.com",
  databaseURL: "https://livevote-25091-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "livevote-25091",
  storageBucket: "livevote-25091.firebasestorage.app",
  messagingSenderId: "559582557422",
  appId: "1:559582557422:web:7ace2ba3588d4372a02fff",
};
