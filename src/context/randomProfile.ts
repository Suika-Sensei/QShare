import { faker } from "@faker-js/faker";
import type { Profile } from "@/hooks/useProfile";

/** A picture drawn here, so the debug fill needs no network */
function randomPicture(width: number, height: number, round: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const hue = faker.number.int({ min: 0, max: 360 });
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, `hsl(${hue} 80% 62%)`);
  gradient.addColorStop(1, `hsl(${(hue + 70) % 360} 70% 38%)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  for (let i = 0; i < (round ? 3 : 7); i++) {
    ctx.beginPath();
    ctx.arc(
      faker.number.int({ min: 0, max: width }),
      faker.number.int({ min: 0, max: height }),
      faker.number.int({ min: height / 8, max: height / 2.5 }),
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  return canvas.toDataURL("image/jpeg", 0.85);
}

/** Debug helper: a whole new made up person on each call */
export function generateRandomProfile(): Profile {
  return {
    name: faker.person.fullName(),
    photo: randomPicture(320, 320, true),
    banner: randomPicture(1200, 400, false),
    age: String(faker.number.int({ min: 18, max: 65 })),
    role: faker.person.jobTitle(),
    company: faker.company.name(),
    city: faker.location.city(),
    about: faker.lorem.sentences(2),
  };
}
