import fs from "fs";
import path from "path";

const moduleName = process.argv[2];

if (!moduleName) {
  console.error("❌ Please provide a module name.");
  console.log("Example: npm run generate:user");
  process.exit(1);
}

const name = moduleName.toLowerCase();
const PascalName = name.charAt(0).toUpperCase() + name.slice(1);

const modulesPath = path.join(process.cwd(), "src", "modules", name);

if (fs.existsSync(modulesPath)) {
  console.error(`❌ Module "${name}" already exists.`);
  process.exit(1);
}

fs.mkdirSync(modulesPath, { recursive: true });

const files = {
  [`${name}.controller.ts`]: `import { Request, Response } from "express";
import { ${PascalName}Service } from "./${name}.service";

export class ${PascalName}Controller {
  static async create(req: Request, res: Response) {
    try {
      const data = await ${PascalName}Service.create(req.body);

      return res.status(201).json({
        success: true,
        message: "${PascalName} created successfully",
        data,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Failed to create ${name}",
        error,
      });
    }
  }

  static async getAll(req: Request, res: Response) {
    try {
      const data = await ${PascalName}Service.getAll();

      return res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Failed to fetch ${name}s",
        error,
      });
    }
  }

  static async getById(req: Request, res: Response) {
    try {
      const data = await ${PascalName}Service.getById(req.params.id);

      return res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Failed to fetch ${name}",
        error,
      });
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const data = await ${PascalName}Service.update(
        req.params.id,
        req.body
      );

      return res.status(200).json({
        success: true,
        message: "${PascalName} updated successfully",
        data,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Failed to update ${name}",
        error,
      });
    }
  }

  static async delete(req: Request, res: Response) {
    try {
      await ${PascalName}Service.delete(req.params.id);

      return res.status(200).json({
        success: true,
        message: "${PascalName} deleted successfully",
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Failed to delete ${name}",
        error,
      });
    }
  }
}
`,

  [`${name}.service.ts`]: `export class ${PascalName}Service {
  static async create(data: unknown) {
    // TODO: Add ${name} creation logic
    return data;
  }

  static async getAll() {
    // TODO: Add ${name} listing logic
    return [];
  }

  static async getById(id: string) {
    // TODO: Add ${name} find-by-id logic
    return {
      id,
    };
  }

  static async update(id: string, data: unknown) {
    // TODO: Add ${name} update logic
    return {
      id,
      data,
    };
  }

  static async delete(id: string) {
    // TODO: Add ${name} delete logic
    return {
      id,
    };
  }
}
`,

  [`${name}.validation.ts`]: `import { z } from "zod";

export const create${PascalName}Schema = z.object({
  // TODO: Add ${name} validation fields
});

export const update${PascalName}Schema = z.object({
  // TODO: Add ${name} validation fields
});

export type Create${PascalName}Input = z.infer<
  typeof create${PascalName}Schema
>;

export type Update${PascalName}Input = z.infer<
  typeof update${PascalName}Schema
>;
`,

  [`${name}.routes.ts`]: `import { Router } from "express";
import { ${PascalName}Controller } from "./${name}.controller";

const router = Router();

router.post(
  "/",
  ${PascalName}Controller.create
);

router.get(
  "/",
  ${PascalName}Controller.getAll
);

router.get(
  "/:id",
  ${PascalName}Controller.getById
);

router.patch(
  "/:id",
  ${PascalName}Controller.update
);

router.delete(
  "/:id",
  ${PascalName}Controller.delete
);

export default router;
`,
};

for (const [fileName, content] of Object.entries(files)) {
  const filePath = path.join(modulesPath, fileName);

  fs.writeFileSync(filePath, content);

  console.log(`✅ Created ${path.relative(process.cwd(), filePath)}`);
}

console.log(`\n🎉 Module "${name}" created successfully!`);